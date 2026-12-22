# Free0 • Android design reference

These PNGs use a 412 × 892 logical viewport at 3× scale. Build responsive Expo components and let the device draw its system bars. Keep existing Django endpoints and data, and use the app's real states. Photos, names, counts and places are examples. Connect new controls only where supported.

## Visual tokens

- DM Sans regular and bold. Use 34/38 for page headings, 23/26 for sections, 17/21 for item titles, 16/24 for body copy, 14/21 for metadata and 12/16 for tab labels.
- Background #FCFBF7, surface #FFFFFF, text #152E27, muted #606C67, primary #006548, mint #E1F3E9, swap #D4FF91, free #FFF1C6, destructive #AA3931.
- 22 dp side gutters at reference width. Grid gap 14 dp. Use two flexible columns. Fields 54 dp high with 15 dp corners. Main actions 56 dp with 17 dp corners. Keep touch targets at least 48 dp, including icon buttons and chips. Allow text scaling and scrolling.
- The welcome illustration and photo sheet are included as design assets. Use listing photos in production.

## Behaviour

- Preserve form values and accessible error text on validation errors. Use keyboard-aware scrolling.
- Home shows recent listings. Explore sorts by distance. Open category selection via the grid icon. Let the user select a locality manually. Hide distances when unavailable.
- Show empty screens only after a successful empty response. Use separate loading and retry states. The bottom navigation stays fixed while results scroll with enough bottom padding for the last row.
- Listing creation uses one local draft across two steps. Back preserves photos and title. Confirm before discarding edits. Publish once and guard against duplicate taps. Show upload progress and failures.
- Unread chats use bold previews and a numeric count. Keep the product thumbnail distinct from the sender avatar.
- Account deletion opens a confirmation screen explaining consequences. Do not delete on the first tap.
