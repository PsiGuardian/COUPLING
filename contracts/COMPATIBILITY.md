# Compatibility — CONTRACTUS 0.3.0 / PERCEPTIO 1.19.0

The release versions of independently distributed packages and the versions of native simulation profiles are separate. This pinned composition targets ARKHE 0.0.48, ZETA 1.19.0, HYDROS 1.0.14, MORPHOS 1.1.7 and COUPLING 0.3.0. The native CIRCULATIO save profile remains 1.18.0. GameBridge API v1 and existing port contracts remain unchanged. PERCEPTIO is opt-in; CONTRACTUS inspection supports read-only providers. No automatic activation in the game.

The workspace verifies an exact reproducible composition (pins.json and SHA-256 lock). This is not a requirement for all independent consumers to use those same package versions. The current ARKHE consumer still checks the exact composition; its generated metadata was synchronized, not weakened. Arbitrary version-range compatibility and negotiation by all historical consumers are not yet implemented. Changing a native package independently requires a new tested composition before deployment, not an artificial increment of the other package versions.

Baseline candidate CI: https://github.com/PsiGuardian/COUPLING/actions/runs/46834191825 . The new metadata composition must pass its own CI before being declared validated. The limits in contractus-validation.md and ZETA docs/PERCEPTIO-validation.md remain applicable. No AETAS activation, fabrication, or distributed transaction guarantee.

Promotion verified: [post-promotion CI](https://github.com/PsiGuardian/COUPLING/actions/runs/46834820439), integration 1246/1246 and provider-recipe 1/1, 490 runtime files verified. Runtime release commit: 58e0daf27678e7c6c33126b6a7c65872c5ee5e22.

## ASSOCIATIO 1.20.0 / TEMPORIS 0.4.0

New reference composition: ARKHE 0.0.48, ZETA 1.20.0, HYDROS 1.0.14, MORPHOS 1.1.7, COUPLING 0.4.0. Native profile versions and existing ports remain unchanged. The new ASSOCIATIO and TEMPORIS paths are opt-in. The game has not activated them. Native candidates verified: [ZETA 155 tests](https://github.com/PsiGuardian/ZETA/actions/runs/46836651337), [COUPLING pinned recipe](https://github.com/PsiGuardian/COUPLING/actions/runs/46836522690). Post-promotion composition CI must be checked separately. No AETAS changes.

## EXPERIMENTUM 1.21.0 / TRANSACTIO 0.5.0

Reference composition ARKHE 0.0.48, ZETA 1.21.0, HYDROS 1.0.14, MORPHOS 1.1.7, COUPLING 0.5.0. Existing profiles unchanged. The native experimental and durable transaction paths are opt-in. The cross-repository recipes use separately pinned newer HYDROS/MORPHOS revisions; they do not upgrade the historical workspace pins. Candidate CI [ZETA 171/171](https://github.com/PsiGuardian/ZETA/actions/runs/46840588692) and [workspace 1298/1298, cross jobs green](https://github.com/PsiGuardian/COUPLING/actions/runs/46840786942). Post-promotion CI must be checked separately. No global distributed atomicity or automatic compensation, no autonomous material invention and no game activation. AETAS unchanged.

## PRAEVISIO 1.22.0 / CAUSALITAS 0.6.0

Reference composition ARKHE 0.0.48, ZETA 1.22.0, HYDROS 1.0.14, MORPHOS 1.1.7, COUPLING 0.6.0. Existing profiles unchanged. Predictive learning and private provenance are opt-in. Candidate CI [ZETA 179/179](https://github.com/PsiGuardian/ZETA/actions/runs/46843084173) and [workspace 1312/1312, all cross jobs green](https://github.com/PsiGuardian/COUPLING/actions/runs/46842984129), the latter with the preceding ZETA candidate before the concurrent risk/calibration addition. Latest candidate [three cross/provider jobs green](https://github.com/PsiGuardian/COUPLING/actions/runs/46843210816) at time of publication. Post-promotion CI verifies the updated combined composition separately. Native physical visibility and live Psi attribution are not certified by the synthetic sensor recipes. No activation in game. AETAS unchanged.
