"""Synthetic offline tests: no model download, no corpus acquisition."""
import json
import tempfile
import unittest
from pathlib import Path
import torch
from bibliotheca_passages import build, retrieve, extract, chunks

def fixture_encode(texts):
    # Deliberately synthetic, tests wiring, not semantic accuracy.
    return torch.tensor([[1.,0.] if "alpha" in t else [0.,1.] for t in texts])

class PassageIndexTest(unittest.TestCase):
    def test_index_search_scope_and_missing_source(self):
        with tempfile.TemporaryDirectory() as temp:
            root=Path(temp)
            entries=[]
            for work, lang, text in [("one","la","alpha"),("two","grc","beta"),("three","en","alpha")]:
                path=f"{work}.json"
                (root/path).write_text(json.dumps({"workId":work,"language":lang,"passages":[{"locus":"1.2","text":text}]}))
                entries.append({"workId":work,"language":lang,"format":"json-passages","path":path,
                    "reader":f"classics-text-reader.html?work={work}&lang={lang}","title":work})
            missing={**entries[0],"workId":"missing","path":"missing.json"}
            out=root/"index"
            m=build({"entries":entries+[missing]},root,out,fixture_encode,"fixture")
            self.assertEqual(m["indexed_works"],3)
            self.assertEqual(m["indexed_editions"],3)
            self.assertFalse(m["complete_for_registry"])
            self.assertEqual(len(m["skipped_entries"]),1)
            result=retrieve(out,torch.tensor([1.,0.]),"fixture",threshold=.5)
            self.assertEqual([x["workId"] for x in result["results"]],["one"])
            self.assertEqual(result["results"][0]["locus"],"1.2")
            self.assertIn("locus=1.2",result["results"][0]["link"])
            self.assertEqual(result["eligible_chunks"],2)
            self.assertEqual(retrieve(out,torch.tensor([1.,0.]),"fixture",language="en",threshold=.5)["results"][0]["workId"],"three")
            self.assertEqual(retrieve(out,torch.tensor([1.,0.]),"fixture",work_id="two",threshold=.5)["results"],[])
            with self.assertRaises(ValueError):
                retrieve(out,torch.tensor([1.,0.]),"wrong-model")
            with self.assertRaises(ValueError):
                build({"entries":entries},root,out,fixture_encode,"fixture")

    def test_long_locus_does_not_crowd_out_other_loci(self):
        with tempfile.TemporaryDirectory() as temp:
            root=Path(temp)
            (root/"work.json").write_text(json.dumps({"workId":"work","language":"la",
                "passages":[{"locus":"1","text":"alpha "*3000},{"locus":"2","text":"alpha"},{"locus":"3","text":"alpha"}]}))
            entry={"workId":"work","language":"la","format":"json-passages","path":"work.json",
                "reader":"classics-text-reader.html?work=work&lang=la"}
            build({"entries":[entry]},root,root/"out",fixture_encode,"fixture")
            result=retrieve(root/"out",torch.tensor([1.,0.]),"fixture",limit=2,threshold=.5)
            self.assertEqual([r["locus"] for r in result["results"]],["1","2"])

    def test_no_invented_loci_or_source_path(self):
        with tempfile.TemporaryDirectory() as temp:
            root=Path(temp)
            entry={"workId":"one","language":"la","format":"json-passages","path":"../outside.json","reader":"classics-text-reader.html?work=one&lang=la"}
            with self.assertRaises(ValueError):
                extract(entry,root)
        self.assertEqual("".join(chunks("a"*2500)),"a"*2500)

if __name__=="__main__":
    unittest.main()
