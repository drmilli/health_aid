# NVIDIA evaluation — task 34

Research date: 2026-12-03. NVIDIA is the approved model direction. Exact model, immutable revision, production hosting and credentials are not yet selected or verified.

## Candidate for synthetic evaluation

Proposed starting candidate: `nvidia/nemotron-3-nano-30b-a3b`. NVIDIA lists it as a hosted NIM example in its [remote model configuration documentation](https://docs.nvidia.com/vss/vision-agent/vss-agents/agent-customization/customize-models/configure-the-llm), and publishes a [model-card page](https://build.nvidia.com/nvidia/nemotron-3-nano-30b-a3b/modelcard). The model-card body was not accessible in this research session, so its model-specific licence and full limitations have not been verified. This is an evaluation candidate, not a clinical endorsement or production selection.

Prototype route: NVIDIA-hosted API with synthetic, non-patient examples only. A model identifier is not an immutable version guarantee. Verify exact deployment revision and availability when creating the account.

NVIDIA's [NIM FAQ](https://docs.api.nvidia.com/nim/docs/product) distinguishes Developer Program prototyping/testing from production use and describes AI Enterprise licensing for production NIM. Confirm the applicable model licence and hosting contract rather than assuming a free developer endpoint is suitable for serving real patients. Self-hosted NIM is an alternative requiring GPU operations and deployment/licensing validation.

## Required evidence before closing task 34

Owner update (2026-12-03): the project owner will handle model/hosting selection and account/credential setup. Engineering remains responsible for integration checks and technical evaluation.

- [ ] Owner selects candidate/model and hosted vs self-hosted route.
- [ ] Record immutable model/container revision where supported; define change-control and rollback when the provider updates a hosted model.
- [ ] Verify model-specific licence and production hosting terms for the chosen route.
- [ ] Verify processor/subprocessor terms, processing locations, retention/deletion and training-use settings. No zero-retention guarantee has been established here.
- [ ] Owner provisions account access and a server-side secret through the deployment secret manager; never place keys in chat, source control or browser variables.
- [ ] Run synthetic evaluations for the chosen feature: grounded support answers, faithful summaries, safe refusal/redirect and no diagnosis/prescribing.
- [ ] Record latency, error behavior, expected usage and costs on the intended infrastructure.
- [ ] Obtain required consent/processing approvals before any real patient input.

No remote inference calls were made, no account was created, and no credential was requested in plaintext. AI remains deferred from the Phase 1 launch gate.
