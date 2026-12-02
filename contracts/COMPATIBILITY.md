# Compatibility — CONTRACTUS 0.3.0 / PERCEPTIO 1.19.0

The release versions of independently distributed packages and the versions of native simulation profiles are separate. This pinned composition targets ARKHE 0.0.48, ZETA 1.19.0, HYDROS 1.0.14, MORPHOS 1.1.7 and COUPLING 0.3.0. The native CIRCULATIO save profile remains 1.18.0. GameBridge API v1 and existing port contracts remain unchanged. PERCEPTIO is opt-in; CONTRACTUS inspection supports read-only providers. No automatic activation in the game.

The workspace verifies an exact reproducible composition (pins.json and SHA-256 lock). This is not a requirement for all independent consumers to use those same package versions. The current ARKHE consumer still checks the exact composition; its generated metadata was synchronized, not weakened. Arbitrary version-range compatibility and negotiation by all historical consumers are not yet implemented. Changing a native package independently requires a new tested composition before deployment, not an artificial increment of the other package versions.

Baseline candidate CI: https://github.com/PsiGuardian/COUPLING/actions/runs/46834191825 . The new metadata composition must pass its own CI before being declared validated. The limits in contractus-validation.md and ZETA docs/PERCEPTIO-validation.md remain applicable. No AETAS activation, fabrication, or distributed transaction guarantee.

Promotion verified: [post-promotion CI](https://github.com/PsiGuardian/COUPLING/actions/runs/46834820439), integration 1246/1246 and provider-recipe 1/1, 490 runtime files verified. Runtime release commit: 58e0daf27678e7c6c33126b6a7c65872c5ee5e22.

## ASSOCIATIO 1.20.0 / TEMPORIS 0.4.0

New reference composition: ARKHE 0.0.48, ZETA 1.20.0, HYDROS 1.0.14, MORPHOS 1.1.7, COUPLING 0.4.0. Native profile versions and existing ports remain unchanged. The new ASSOCIATIO and TEMPORIS paths are opt-in. The game has not activated them. Native candidates verified: [ZETA 155 tests](https://github.com/PsiGuardian/ZETA/actions/runs/46836651337), [COUPLING pinned recipe](https://github.com/PsiGuardian/COUPLING/actions/runs/46836522690). Post-promotion composition CI must be checked separately. No AETAS changes.
