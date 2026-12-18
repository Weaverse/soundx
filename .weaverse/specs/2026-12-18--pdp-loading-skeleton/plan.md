# Implementation and verification

1. Copy the existing product detail `loading.tsx` from the storefront journeys worktree.
2. Remove the nested text-only fallback so the segment can show the skeleton while the product loads.
3. Verify the Arc One response streams the skeleton before the product heading. Run the repository checks.

## Deferred work

Visual verification of cold client navigation at each viewport.

## Files touched

- `src/app/products/[handle]/loading.tsx`
- `src/app/products/[handle]/page.tsx`
- `README.md`, `plan.md`, and `work-logs.md` in this spec directory
