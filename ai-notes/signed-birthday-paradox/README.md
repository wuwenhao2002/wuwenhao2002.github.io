# A Signed Birthday Paradox and Near-Optimal Bipartiteness Testing

This is the GitHub record accompanying the first entry in the [AI Notes section](https://wuwenhao2002.github.io/ai-notes.html#signed-birthday-paradox).

## Record

- **First listed:** 11 December 2026
- **Document:** 46-page research manuscript
- **Category:** AI-generated research note; property testing
- **Authorship:** No human authorship is claimed.
- **Submission status:** This record does not assert submission to Hexagon, arXiv, a conference, or a journal.

## Summary

The manuscript studies bipartiteness testing through reversible signed Markov chains. Its central tool is a signed birthday paradox: a stationary lazy signed walk finds an opposite-parity revisit in a time controlled by the trace of the squared signed Green operator, without an assumption on mixing time. A trace bound and a variational localization principle are combined with an anchor network to obtain testers in the dense and bounded-degree graph models.

## Main results stated in the manuscript

- **Dense graph model:** a one-sided adaptive tester with query complexity
  \(O(\varepsilon^{-3/2}\log^6(1/\varepsilon))\).
- **Bounded-degree graph model:** a one-sided tester with query complexity
  \(O(\varepsilon^{-3/2}\log^{5/2}(1/\varepsilon)\sqrt n)\).
- **Robust subsampling:** a uniformly random sample of
  \(O(\varepsilon^{-1}\log(1/\varepsilon))\) vertices induces a subgraph that is
  \(\Omega(\varepsilon)\)-far from bipartite with probability at least 0.9.

These are the manuscript's stated claims, not an independent verification by this record.

## Source availability

The source PDF supplied for this entry is not currently mirrored in this repository. This README is a metadata and summary record, not the full manuscript.

---

The note is shared for community scrutiny. Corrections and substantive feedback are welcome.
