# UTSAV

UTSAV is a festival digital twin for crowd planning, congestion-aware navigation
and accessibility-aware visitor guidance. It includes Christmas and New Year
venue layouts, an interactive 2D map, organizer controls, visitor routing,
analytics and planning recommendations.

## Features

- Christmas market and New Year celebration venues
- JavaScript agent-based crowd simulation with dwell time and queues
- Congestion-aware Dijkstra routing, closures and step-free routing
- Organizer simulation controls, scenarios and live crowd metrics
- Visitor source/destination selection, alternatives and directions
- Emergency exits and first-aid shortcuts
- Interactive Canvas 2D festival map
- Baseline versus optimized routing analytics with CSV/JSON export
- Deterministic local recommendations and optional AWS Bedrock integration
- Responsive, keyboard-accessible UI with reduced-motion support

## Architecture

- `frontend/src/sim`: simulation engine, venue graph, routing and analysis
- `frontend/src/viewport`: interactive Canvas 2D festival viewport
- `frontend/src/pages`: landing, festival selection, organizer, visitor,
  analytics and planning workflows
- `frontend/src/services`: local/AWS mode adapter and local recommendations
- `shared/venues`: shared festival layout JSON
- `blender`: source assets and export script
- `UtsavUnity`: preserved Unity 6000.7.1f1 project for possible future use
- `aws`: SAM/Lambda/Bedrock integration retained for future cloud mode

## Technology stack

- React 18, Redux Toolkit, React Router 7 and Vite 8
- Tailwind CSS, Recharts and Lucide icons
- JavaScript simulation engine with deterministic seeded demand
- Shared JSON venue schema and dependency-free venue validator
- AWS SAM, API Gateway, Lambda, CloudWatch Logs, IAM and Bedrock
- AWS SDK for JavaScript v3 (`@aws-sdk/client-bedrock-runtime`)

## Simulation and routing

The frontend engine generates seeded demand, advances visitors on the venue
graph, manages queues and dwell times, and emits live occupancy. Routing uses
Dijkstra over venue edges. Baseline routing minimizes distance; congestion-aware
routing adds occupancy, waiting and closure costs. Accessibility mode removes
edges that are not step-free.

## Local setup

Requirements: Node.js 20.19+ or 22.12+ and npm.

```powershell
cd frontend
npm ci
npm run dev
```

Open the URL printed by Vite. Local mode is the default and requires no AWS
credentials or API URL:

```dotenv
VITE_API_MODE=local
VITE_API_BASE_URL=
```

The active website uses the interactive Canvas 2D festival map for both Christmas
and New Year. The simulation engine remains the source of truth for visitor
positions, congestion, queues, closures and route selection.

## Blender and preserved Unity assets

The existing low-poly FBX assets are stored in `blender/fbx` and copied into
`UtsavUnity/Assets/UTSAV/Resources`. The original Unity project and scene builder
remain available for possible future use but are not loaded by the active
website.

The existing Blender export script can re-export the current assets:

```powershell
blender --background blender/utsav_assets.blend `
  --python blender/export_unity_assets.py -- --out blender
```

Do not regenerate Blender assets unless the source models change.

## AWS integration and deployment status

`aws` contains the existing SAM template, Lambda handlers and Bedrock adapter.
Local mode remains the default. AWS mode is only enabled by:

```dotenv
VITE_API_MODE=aws
VITE_API_BASE_URL=https://actual-api-gateway-url/prod
```

Cloud failures fall back to local routing and local recommendations. No AWS
credentials are requested by this repository or the frontend.

### Implemented versus successfully deployed

Implemented and locally validated:

- SAM template for API Gateway, two Lambda functions, log groups and IAM policy
- Congestion-aware Lambda route calculation
- Bedrock `Converse` recommendations handler using the AWS SDK
- Frontend AWS API adapter with local fallback
- CloudFormation/SAM build and template validation

Successfully deployed services:

- None in this workspace. Account-level regional service eligibility currently
  prevents Lambda and CloudFormation deployment.

Do not repeatedly retry deployment, upgrade the AWS account or create paid
resources. The account owner must resolve the service eligibility restriction
before any deployment attempt.

### Manual deployment commands

Run these only after the account restrictions are resolved and the intended
region supports the configured Bedrock model:

```powershell
cd aws
npm ci
npm test
sam validate --lint
sam build
sam deploy --stack-name utsav-prod --region us-east-1 --resolve-s3 `
  --capabilities CAPABILITY_IAM `
  --parameter-overrides CorsOrigin=https://your-domain.example `
    BedrockModelId=anthropic.claude-haiku-4-5-20251001-v1:0 `
  --no-confirm-changeset
```

Read the deployed API Gateway URL:

```powershell
aws cloudformation describe-stacks --stack-name utsav-prod --region us-east-1 `
  --query "Stacks[0].Outputs[?OutputKey=='ApiBaseUrl'].OutputValue" --output text
```

Set that URL as `VITE_API_BASE_URL` and rebuild the frontend:

```dotenv
VITE_API_MODE=aws
VITE_API_BASE_URL=https://actual-api-gateway-url/prod
```

```powershell
cd frontend
npm ci
npm run build
```

The template's `CorsOrigin` parameter must match the public frontend origin.

### Local SAM validation commands

The preserved SAM commands for future use are:

```powershell
cd aws
npm test
sam validate --lint
sam build
```

## Tests and actual validation

Latest validation performed in this workspace:

```text
Frontend unit tests: 6/6 passed
AWS compatibility tests: 4/4 passed
Frontend production build: passed
Frontend npm audit: 0 vulnerabilities
AWS npm audit: 0 vulnerabilities
SAM template validation: passed
SAM local build: passed
```

Run the checks:

```powershell
cd frontend
npm test
npm run build

cd ../aws
npm test
```

The latest Unity EditMode batch run exited successfully, but no test-results
XML was produced by this environment. The previous recorded Unity EditMode
result was 2/2 passed. Do not treat the latest run as a test-count pass.

## Static hosting

Build the SPA:

```powershell
cd frontend
npm run build
```

Publish `frontend/dist`. The included `public/_redirects` provides SPA fallback
for Netlify-compatible hosts. For IIS, Apache or Nginx, configure all non-file
routes to return `index.html`.

Repository deployment files:

- `amplify.yml`: AWS Amplify build from repository root
- `netlify.toml`: Netlify build from repository root

For AWS Amplify, create a new app from this repository and use `amplify.yml`.
Set `VITE_API_MODE=local` in the Amplify environment. For Netlify, import the
repository and use `netlify.toml`. Set the same environment variable in the
Netlify dashboard. The current build configuration defaults to local mode,
so the environment variable is only required if the host injects another
value.
The public SPA route is `/festivals`; the old root route redirects there.

## Environment and secrets

Copy `frontend/.env.example` to `frontend/.env` only when overrides are needed.
The repository ignores `.env`, `.env.*`, `node_modules`, SAM build output,
Unity generated directories and generated WebGL build artifacts.
`.env.example` remains tracked.

Never commit API keys, AWS credentials or activation files.

## Known limitations

- AWS deployment remains blocked by account-level service eligibility.
- The frontend uses a deterministic local simulation, not real-world safety
  guarantees or live venue sensor data.
- Cloud responses are optional and are not fabricated when unavailable.

See [DEMO.md](DEMO.md) for a concise demonstration flow.
