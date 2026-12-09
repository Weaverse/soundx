# Agent instructions

- Status: Verified locally on development and production builds. Public demo verification is pending.
- Owner: SoundX maintainers
- Created: 2026-12-08
- Last Updated: 2026-12-08

## Original Prompt

[SoundX issue #40](https://github.com/Weaverse/SoundX/issues/40) requires an agent manifest with links to the UCP profile, sitemap and published policies. The reviewer asks to wire both `/agents.md` and `/llms.txt` to Weaverse's `serveAgentsMd` Next.js helper.

## Summary

Both endpoints use the same server handler and the storefront's canonical origin. Add the published Shipping Policy to the shared policy loader so the link supplied by the SDK resolves in SoundX and appears in its sitemap.
