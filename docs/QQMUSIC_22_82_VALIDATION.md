# QQ Music 22.82 compatibility validation

Prepared 2026-11-27 for connector `22.82.1` and profile pack `1.6.0`,
covering the x86 installation `QQMusic2282.23.32.21` (file version `22.82`).
The existing schema 2 calling templates and native implementation are unchanged.
The core minimum remains `1.2.5`; the independent profile pack remains usable
by connector `22.76.1` and newer. No core release is required.

## Exact build and addresses

```text
QQMusic.dll       8BC22169F737BF57554D1D74549EBBDBF7198D3D6EDA8225004A033A755DFFEE
QQMusicCommon.dll AE989987949FE9A9EABE6F664D3175109ECD3E3171C86122CDCEC71B972A4EFC
QQMusicApi.dll    0F891469E38D7C29FF82BD53406808A95D834F90802393F06E1CF1B76B204783
```

Compared with the reviewed 22.80 profile, AddSongs moves from `0x00494300`
to `0x004943A0`; the single-song dispatch moves from `0x004E25F4` to
`0x004E2684`, with bytes `E8 D7 90 16 00` targeting `0x0064B760`.
The other consumed profile addresses retain their 22.80 values.

## Static validation

- All 31 saved client code windows normalize identically, including the complete
  AddSongs body (900 instructions / 2812 bytes), SongItem constructor/destructor,
  CString manager/nil getter, list functions and receiver-related windows.
  Image addresses and external call targets are normalized; small field offsets,
  allocation sizes, stack cleanup and window-internal branches remain compared.
- All 18 saved Type4 API windows retain identical raw-byte hashes and
  disassembly. All 42 Type4 instruction witnesses pass.
- 46 independent contract witnesses verify the actual Common IID, CatMgr COM
  map/object offset `0x14`, constructor-assigned vtable, GetSongInfo slot `0x34`
  with `ret 0x1C`, and Release slot `0x08` with its adjustment and `ret 4`.
- CString uses the native manager's slot `0x0C` and 16-byte data header.
  Reference acquisition, AddSongs ownership/release and caller cleanup were
  checked from raw instructions. Direct callers disambiguate the constructor
  candidates. The 34 list-helper branch targets are instruction boundaries.
- The production disk-only analyzer passes all 26 required checks and the
  optional menu check, without opening the QQ process.

An independent review found no blocker to a controlled live insertion. The 31
windows include repeated callback templates and are not 31 unique functions or
a proof of the full receiver graph. Comparison used saved 22.80 raw disassembly,
not a complete old DLL pair. Arbitrary transitive functions and exception-unwind
closures remain outside this bounded review.

## Automated and live validation

The full connector solution builds with zero warnings/errors. Ten relevant
test programs, two PowerShell policy tests, catalog/profile policy checks and
the framework-dependent package smoke test pass: 33 validation steps total.
The native ABI harness passes 2795 managed emitted-x86 simulation checks across
real 22.71/22.76/22.80/22.82 profiles and an artificial future relocation case.
External-profile tests cover late installation/reload, exact three-DLL identity,
mixed or missing hashes, retention of older profiles and downgrade protection.

A separate background process ran the new 22.82.1 package with no external
profile directory. Probe and song search succeeded using the bundled profile.
QQ initially had no current-session playback anchor; explicit background
Resume/Pause established one before insertion. Exactly one InsertNext requested
song ID `97773` (晴天), followed by a clean connector shutdown.

The durable process-epoch receipt confirms stage 5, the requested resolved ID,
successful CatMgr/GetSongInfo results, restored dispatch bytes, unchanged current
track and foreground, and no restart requirement. The exposed 4096-byte callback
allocation remains retained under the existing lifetime policy. Final media
state is Paused, and shutdown reports `stopped=true`, `drained=true`.

No mouse/keyboard automation, Next, queue clearing or player setting changes
were used. The test song remains in the queue. This run did not enumerate the
whole queue, play the inserted song, restore the exact initial timeline, or
exercise natural-end guards, all VIP tracks or every older player build.

## Publication contract

Connector `qqmusic-v22.82.1` publishes exactly the Awoo framework-dependent ZIP
and its signature/hash sidecars. Profile `qqmusic-profiles-v1.6.0` publishes two
alias ZIPs with sidecars, preserving every previously published profile document.
The frozen v1 connector catalog and legacy `profiles.qqmusic` entry remain
unchanged; only the forward QQ connector entry and `profiles.qqmusicV2` advance.
Release acceptance verifies Actions, catalog bot commits, signatures/hashes,
canonical full/Range downloads and isolated installation by the current core.
Unknown builds still fail exact-profile validation; no universal update-proof
claim is made.
