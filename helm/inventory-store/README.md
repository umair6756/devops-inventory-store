# inventory-store Helm chart

Helm equivalent of the plain manifests in `k8s/` — same 9 backend services, MySQL, and
frontend, but templated so you can override any image/tag/replica count/resource limit
per environment with `--set` or a values file, instead of editing YAML.

## Install

```bash
cd helm
helm install inventory-store ./inventory-store -n inventory-store --create-namespace
```

Preview the rendered manifests without installing anything:

```bash
helm template inventory-store ./inventory-store -n inventory-store
```

Upgrade after changing values:

```bash
helm upgrade inventory-store ./inventory-store -n inventory-store
```

Uninstall:

```bash
helm uninstall inventory-store -n inventory-store
```

## Setting image names/tags (the point of this chart)

Every component has its own `image.repository` / `image.tag` / `image.pullPolicy` in
`values.yaml`. Retarget one service:

```bash
helm upgrade --install inventory-store ./inventory-store -n inventory-store \
  --set services.authService.image.repository=ghcr.io/your-org/inventory-auth-service \
  --set services.authService.image.tag=1.2.3
```

Or retarget everything at once with a values file — copy this into e.g. `values-prod.yaml`:

```yaml
services:
  authService:
    image: { repository: ghcr.io/your-org/inventory-auth-service, tag: "1.2.3" }
  productService:
    image: { repository: ghcr.io/your-org/inventory-product-service, tag: "1.2.3" }
  inventoryService:
    image: { repository: ghcr.io/your-org/inventory-inventory-service, tag: "1.2.3" }
  orderService:
    image: { repository: ghcr.io/your-org/inventory-order-service, tag: "1.2.3" }
  supplierService:
    image: { repository: ghcr.io/your-org/inventory-supplier-service, tag: "1.2.3" }
  analyticsService:
    image: { repository: ghcr.io/your-org/inventory-analytics-service, tag: "1.2.3" }
  notificationService:
    image: { repository: ghcr.io/your-org/inventory-notification-service, tag: "1.2.3" }
  fileService:
    image: { repository: ghcr.io/your-org/inventory-file-service, tag: "1.2.3" }
apiGateway:
  image: { repository: ghcr.io/your-org/inventory-api-gateway, tag: "1.2.3" }
frontend:
  image: { repository: ghcr.io/your-org/inventory-frontend, tag: "1.2.3" }
```

```bash
helm upgrade --install inventory-store ./inventory-store -n inventory-store -f values-prod.yaml
```

Building/pushing the images themselves is unchanged from the plain-manifests version — see
`k8s/README.md`'s "Building and pushing images" section (same Dockerfiles, same build
contexts).

## Before installing anywhere real

1. **Secrets** (`values.yaml` → `secrets:`): every value there is a placeholder identical to
   `docker-compose.yml`'s. Override `jwtSecret`, `jwtRefreshSecret`, `dbPassword`,
   `mysqlRootPassword`, `mysqlPassword`, `smtpUser`, `smtpPass` via `--set` / `-f` / `--set-file`,
   or manage them outside the chart entirely (Sealed Secrets, External Secrets Operator, SOPS,
   Vault) and disable/remove `templates/secret.yaml` if you do.
2. **CORS** (`values.yaml` → `config.allowedOrigins`): set to your real frontend origin(s).
   `config.nodeEnv: production` disables the gateway's built-in localhost dev-origin fallback
   (see `inventory-management/api-gateway/src/app.js`), so this must be correct.
3. **Ingress** (`values.yaml` → `ingress:`): set `host` to your real domain, and either point
   `tls.secretName` at a real TLS secret / cert-manager `Issuer`, or set `ingress.tls.enabled:
   false`. Set `ingress.enabled: false` entirely if you're fronting this some other way.
4. **Storage** (`mysql.persistence` / `services.fileService.persistence`): both PVCs omit
   `storageClassName` by default (uses the cluster default). Set one explicitly if your cluster
   has none, or you need a specific class.

## Design notes

- **Service names are fixed, not release-prefixed.** `inventory-frontend/nginx.conf` proxies
  `/api/` to `http://api-gateway:3000/api/`, and every service's `*_SERVICE_URL` config value
  (rendered into the `backend-config` ConfigMap) hardcodes short names like `auth-service`. So
  unlike a typical chart, Service `metadata.name` here is `.Values.services.<x>.name` as-is, not
  `{{ include "inventory-store.fullname" . }}`. This means **you should not install two releases
  of this chart into the same namespace** - they'd collide on Service names. Use separate
  namespaces per environment/release instead (which you'd want anyway, for the separate MySQL
  data).
- **`templates/services.yaml` is one template, not eight.** It `range`s over `.Values.services`
  and emits a Deployment + Service (+ PVC, for `fileService`) per entry, since all 8
  microservices are structurally identical (same envFrom, same `/health` probes, same shape) and
  differ only in name/port/image/resources/persistence - which is exactly what `values.yaml`
  parameterizes. `api-gateway` and `frontend` get their own template files since they're each
  genuinely different (gateway has no persistence; frontend has no env vars and a different
  port/probe target).
- **`files/schema.sql`** is a copy of `inventory-management/shared/database/schema.sql`, loaded
  into the `mysql-init-schema` ConfigMap via `.Files.Get` (see
  `templates/mysql-init-configmap.yaml`) - unlike the plain `k8s/` manifests, which had to embed
  the SQL by hand because raw `kubectl kustomize` refuses to read files outside its root, Helm's
  `.Files.Get` reads any file inside the chart directly, so there's no manual copy-paste
  transcription risk. It's still a copy, though - re-copy the file if the schema changes.
- **Known application bugs are unchanged by packaging.** The e2e test suite in `testing/` found
  real bugs in the services themselves (unwired input validation on products/categories/
  suppliers/purchase-orders, a broken inventory transaction path, partial-update crashes on
  categories/warehouses/order-payments) - see `testing/README.md`. This chart deploys those
  services as they are; it doesn't patch them.
