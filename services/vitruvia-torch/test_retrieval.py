"""CPU contract tests; embedding fixtures are synthetic, not semantic accuracy."""
import unittest
from unittest.mock import patch
import torch
from fastapi.testclient import TestClient
import app as core

class RetrievalContract(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(core.app)
        self.body = {"question": "¿Quién fue Leonardo da Vinci?", "sources": [
            {"title": "Leonardo da Vinci", "excerpt": "Pintor e inventor del Renacimiento."},
            {"title": "Vitruvio", "excerpt": "Autor de De architectura."},
            {"title": "Astronomía", "excerpt": "Estudio de los cuerpos celestes."}]}
        self.vectors = torch.tensor([[1., 0.], [1., 0.], [.5, .5], [0., 1.]])

    def test_cosine_order_and_stable_ties(self):
        self.assertEqual(core.rank_vectors(self.vectors[0], self.vectors[1:]), [0, 1, 2])
        self.assertEqual(core.rank_vectors(torch.tensor([1., 0.]), torch.tensor([[1., 0.], [1., 0.]])), [0, 1])

    def test_invalid_vectors_are_rejected(self):
        q = torch.tensor([1., 0.])
        p = torch.tensor([[1., 0.], [.5, .5], [0., 1.], [-1., 0.]])
        cases = [(torch.zeros(2), p), (q, torch.zeros(1, 2)),
                 (q, torch.tensor([[float("nan"), 0.]])),
                 (q, torch.tensor([[float("inf"), 0.]])),
                 (q, torch.empty(0, 2)), (q, torch.ones(1, 3)),
                 (q.reshape(1, 2), p), (torch.empty(0), torch.empty(1, 0))]
        for a, b in cases:
            with self.subTest(query_shape=a.shape, passage_shape=b.shape):
                with self.assertRaises(ValueError):
                    core.rank_vectors(a, b)

    def test_cosine_scale_invariance(self):
        q = torch.tensor([1., 0.])
        p = torch.tensor([[1., 0.], [.5, .5], [0., 1.], [-1., 0.]])
        self.assertEqual(core.rank_vectors(q, p), [0, 1, 2, 3])
        self.assertEqual(core.rank_vectors(q, p * 100), [0, 1, 2, 3])

    def test_duplicate_passages_encode_once_and_preserve_indices(self):
        payload = dict(self.body)
        payload["sources"] = [self.body["sources"][0], self.body["sources"][1], self.body["sources"][0]]
        request = core.ResearchRequest(**payload)
        vectors = torch.tensor([[1., 0.], [1., 0.], [0., 1.]])
        with patch.object(core, "embeddings", return_value=vectors) as encode:
            self.assertEqual(core.retrieve(request), [0, 2, 1])
            self.assertEqual(len(encode.call_args.args[0]), 3)

    def test_malformed_embedding_batch_is_rejected(self):
        with patch.object(core, "embeddings", return_value=torch.ones(2, 2)):
            with self.assertRaises(ValueError):
                core.retrieve(core.ResearchRequest(**self.body))

    def test_generation_deduplicates_evidence_not_ranking(self):
        payload = dict(self.body)
        payload["sources"] = [self.body["sources"][0], self.body["sources"][0], self.body["sources"][1]]
        vectors = torch.tensor([[1., 0.], [1., 0.], [0., 1.]])
        with patch.object(core, "embeddings", return_value=vectors), patch.object(core, "synthesize", return_value="Respuesta [1]") as gen:
            rank = self.client.post("/rank", json=payload)
            self.assertEqual(rank.status_code, 200)
            self.assertEqual(rank.json()["source_indices"], [0, 1, 2])
            answer = self.client.post("/research", json=payload)
            self.assertEqual(answer.status_code, 200)
            self.assertEqual(answer.json()["source_indices"], [0, 2])
            self.assertEqual(answer.json()["citation_sources"], {"1": 0, "2": 2})
            self.assertEqual(len(gen.call_args.args[1]), 2)

    def test_citations_follow_reranked_source_indices(self):
        vectors = torch.tensor([[1., 0.], [0., 1.], [-1., 0.], [1., 0.]])
        with patch.object(core, "embeddings", return_value=vectors), patch.object(core, "synthesize", return_value="Respuesta [1]"):
            response = self.client.post("/research", json=self.body)
            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.json()["source_indices"], [2, 0, 1])
            self.assertEqual(response.json()["citation_sources"], {"1": 2, "2": 0, "3": 1})

    def test_rank_without_generation(self):
        with patch.object(core, "embeddings", return_value=self.vectors), patch.object(core, "synthesize", side_effect=AssertionError("must not generate")) as gen:
            response = self.client.post("/rank", json=self.body)
            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.json()["source_indices"], [0, 1, 2])
            self.assertFalse(response.json()["generation_used"])
            gen.assert_not_called()

    def test_generation_failure_preserves_retrieval(self):
        with patch.object(core, "embeddings", return_value=self.vectors), patch.object(core, "synthesize", side_effect=RuntimeError("weights missing")):
            response = self.client.post("/research", json=self.body)
            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.json()["status"], "retrieval_only")
            self.assertIsNone(response.json()["answer"])
            self.assertEqual(response.json()["source_indices"], [0, 1, 2])

    def test_embedding_failure_is_not_success(self):
        with patch.object(core, "embeddings", side_effect=RuntimeError("model missing")):
            response = self.client.post("/rank", json=self.body)
            self.assertEqual(response.status_code, 503)
            self.assertFalse(core.LOCK.locked())

if __name__ == "__main__":
    unittest.main()
