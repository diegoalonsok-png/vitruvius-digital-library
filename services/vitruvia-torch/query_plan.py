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


# Context is valuable for a dependent question, but indiscriminate concatenation
# contaminates retrieval when a conversation changes discipline.
_FOLLOWUP = re.compile(
    r"^(?:and\s+(?:what|how|why|when|where|who|which|its|their)|"
    r"what\s+about\s+(?:it|them|the\s+(?:first|second|former|latter))|"
    r"(?:compare|explain|expand|clarify)\s+(?:it|that|them|the\s+(?:first|second|former|latter))\b|"
    r"(?:the\s+(?:first|second|former|latter))\b|"
    r"(?:give|show|provide)\s+(?:me\s+)?(?:the\s+)?(?:sources|references|examples)\s*(?:please)?[.!?]*$|"
    r"y\s+(?:c[oó]mo|qu[eé]|por\s+qu[eé]|cu[aá]l|cu[aá]ndo|d[oó]nde|sus)\b|"
    r"(?:comp[aá]ralo|comp[aá]rala|comp[aá]ralos|comp[aá]ralas|explic[aá]lo|ampli[aá]lo)\b|"
    r"(?:el|la)\s+(?:primer[oa]?|segund[oa]|anterior|[uú]ltim[oa])\b|"
    r"(?:dame|mostrame|mu[eé]strame)\s+(?:las|los)\s+(?:fuentes|referencias|ejemplos)[.!?]*$|"
    r"et\s+(?:comment|pourquoi|quand|o[uù]|quel|quelle|ses|leurs)\b|"
    r"(?:le|la)\s+(?:premier|premi[eè]re|second|seconde|dernier|derni[eè]re)\b|"
    r"(?:donnez|montrez|citez)\s+(?:les\s+)?(?:sources|r[eé]f[eé]rences|exemples)[.!?]*$)",
    re.IGNORECASE,
)
_RESET = re.compile(r"^(?:new\s+(?:topic|question)|changing\s+(?:the\s+)?subject|otra\s+pregunta|cambiando\s+de\s+tema|nuevo\s+tema|autre\s+question|changeons\s+de\s+sujet)\b", re.IGNORECASE)

def contextual_questions(question, previous):
    """Conservative candidate for contextual retrieval, not a full intent model.

    Preserve the latest self-contained anchor when a follow-up chain continues;
    explicit resets and standalone questions do not inherit a previous topic.
    """
    def dependent(text):
        text = text.strip().lstrip("¿¡").strip()
        return not _RESET.match(text) and bool(_FOLLOWUP.match(text))
    if not dependent(question):
        return []
    selected = []
    for prior in reversed(list(previous)[-3:]):
        if not prior.strip():
            continue
        selected.append(prior.strip())
        if not dependent(prior):
            break
    return list(reversed(selected)) if selected and not dependent(selected[-1]) else []
