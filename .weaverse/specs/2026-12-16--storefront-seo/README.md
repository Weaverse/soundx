# Storefront metadata and indexing

- Status: implemented and verified locally; awaiting review
- Owner: @HoangHuy1305HP; technical review: @hta218
- Created: 2026-12-16
- Last Updated: 2026-12-16

## Original Prompt

[Issue #7, task 2](https://github.com/Weaverse/soundx/issues/7): “Complete metadata, canonical/hreflang, sitemap, robots and appropriate indexing behavior.” Review local Forward, Pilot and Aspen and earlier reviewer comments. Work on `codex/issue-7-production-readiness` after PR #50, preserve Task 1 and stop before commit, push or publication.

## Summary

The public routes share runtime-origin SEO and keep navigation URLs separate from crawl URLs. Index only verified, published routes; prevent Storefront API, checkout and customer account changes from being mixed into this work. The production-readiness branch was fast-forwarded from `3ca6c01` to `c7e6071`; conflicting Task 1 work and PR #50 were combined without a new commit.
