import unittest
from query_plan import retrieval_focus

class QueryPlanTests(unittest.TestCase):
    def test_english(self):
        self.assertEqual(retrieval_focus('Explain the origin of Gothic vaulting. Give references.'), 'Explain the origin of Gothic vaulting.')
    def test_spanish(self):
        self.assertEqual(retrieval_focus('Explicá el origen de los arbotantes medievales. Citá las fuentes.'), 'Explicá el origen de los arbotantes medievales.')
    def test_french(self):
        self.assertEqual(retrieval_focus('Expliquez le rôle des arcs-boutants médiévaux. Citez les sources.'), 'Expliquez le rôle des arcs-boutants médiévaux.')
    def test_multiple(self):
        self.assertEqual(retrieval_focus('Compare the two medieval vault systems. Use a table. Answer in French.'), 'Compare the two medieval vault systems.')
    def test_substantive_constraint(self):
        self.assertIsNone(retrieval_focus('Explain medieval vaulting. Cite sources from the twelfth century only.'))
    def test_new_subject(self):
        self.assertIsNone(retrieval_focus('Explain medieval vaulting. Compare it with Roman concrete.'))
    def test_short_reference(self):
        self.assertIsNone(retrieval_focus('And that? Give references.'))
    def test_single(self):
        self.assertIsNone(retrieval_focus('Give references for the original treatise.'))
    def test_negation(self):
        self.assertIsNone(retrieval_focus('Explain medieval vaulting. Do not cite references.'))
    def test_newline_without_format(self):
        self.assertIsNone(retrieval_focus("Explain medieval vaulting.\nCompare Roman concrete."))
    def test_partial(self):
        self.assertEqual(retrieval_focus('Explain medieval vaulting. Compare Gothic and Roman systems. Give references.'), 'Explain medieval vaulting. Compare Gothic and Roman systems.')

if __name__ == '__main__':
    unittest.main()
