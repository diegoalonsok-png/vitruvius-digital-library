"""Conservative optional retrieval focus; the original question is never replaced."""
import re

# Only complete, presentation-only clauses. Never strip substantive requirements.
_FORMAT = re.compile(
    r"(?:give|provide|include|add|list|cite)\s+(?:the\s+)?(?:sources|references|citations|bibliography)"
    r"|(?:answer|respond|write)\s+in\s+(?:english|spanish|french)"
    r"|(?:use|include|provide)\s+(?:a\s+)?(?:table|bullet points|numbered list)"
    r"|(?:inclu[ií]|incluye|incluya|cit[aáe]|da|dame|proporcion[aáe])\s+(?:las\s+)?(?:fuentes|referencias|citas|bibliograf[ií]a)"
    r"|(?:respond[eéa]|escrib[eía])\s+en\s+(?:ingl[eé]s|castellano|espa[nñ]ol|franc[eé]s)"
    r"|(?:us[aáe]|inclu[ií]|incluye)\s+(?:una\s+)?(?:tabla|lista numerada)"
    r"|(?:citez|indiquez|donnez|ajoutez)\s+(?:les\s+)?(?:sources|r[eé]f[eé]rences|citations)"
    r"|(?:r[eé]pondez|[eé]crivez)\s+en\s+(?:anglais|fran[cç]ais|espagnol)"
    r"|(?:utilisez|incluez)\s+un\s+tableau",
    re.IGNORECASE,
)

def retrieval_focus(question):
    """Return a second search view only for explicit trailing format clauses."""
    original = question.strip()
    parts = re.split(r"(?<=[.!?;])\s+|\n+", original)
    if len(parts) < 2:
        return None
    count = len(parts)
    while len(parts) > 1 and _FORMAT.fullmatch(parts[-1].strip().rstrip('.;!?').strip()):
        parts.pop()
    focus = ' '.join(parts).strip()
    if len(parts) == count or len(re.findall(r"\w+", focus)) < 4:
        return None
    return focus
