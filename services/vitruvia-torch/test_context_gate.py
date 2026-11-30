import unittest
from query_plan import contextual_questions

class ContextTests(unittest.TestCase):
    def test_mixed_subjects(self):
        a = "Explain Roman aqueducts."
        b = "Explain thermal expansion."
        f = "And why?"
        cases = [
            ("Explain blackbody radiation.", [a], []),
            ("Compará Kant y Hegel.", [a], []),
            ("Compare the French Revolution and the English Civil War.", [a], []),
            ("Expliquez la diffraction.", [a], []),
            ("Otra pregunta: ¿qué es la inercia?", [a], []),
            ("And how does it work?", [a,b], [b]),
            ("The second", [a,b,f], [b,f]),
            ("¿Y cómo se calcula?", [a,b], [b]),
            ("Dame las fuentes.", [a,b], [b]),
            ("Compáralo con otro sistema.", [a,b], [b]),
            ("Et pourquoi ?", [a,b], [b]),
            ("Donnez les références.", [a,b], [b]),
            ("And why?", [f], []),
            ("And why?", [], []),
            ("Give sources for Newtonian mechanics.", [a], [])
        ]
        for question, history, expected in cases:
            with self.subTest(question=question):
                self.assertEqual(contextual_questions(question, history), expected)

if __name__ == "__main__":
    unittest.main()
