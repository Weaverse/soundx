# Agent Ready product metadata

| Field | Value |
| --- | --- |
| Status | Verified locally. Public demo scan pending. |
| Owner | SoundX maintainers |
| Created | 2026-12-10 |
| Last Updated | 2026-12-10 |

## Original Prompt

[SoundX issue #36](https://github.com/Weaverse/SoundX/issues/36) asks for the public SoundX demo to score B (75+) on Agent Ready. The issue calls for closing the sub-issues, releasing by December 30, and posting a passing live scan by December 31, 2026.

## Summary

The December 10 scan scored 46/100 after [PR #45](https://github.com/Weaverse/SoundX/pull/45) closed issues #37 through #40. The scanner found the sitemap, robots directives, agent instructions, and policies. It found no product structured data or social metadata, and the homepage did not advertise the UCP profile. [SoundX scan report](https://isyourstoreagentready.com/scan/sound-x.vercel.app)

This follow-up adds Product JSON-LD for the selected variant, Open Graph and Twitter Card metadata, and a homepage `Link` response header that points to the existing UCP profile.
