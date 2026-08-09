# Kubernetes manifests - inventory-store

Kubernetes equivalent of `docker-compose.yml`: one Deployment+Service per microservice, a MySQL
StatefulSet, the frontend, an Ingress, and HPAs. These are **manifests only** - nothing here has
been applied to a cluster. Review `01-secret.yaml` and `02-configmap.yaml` before you do.

## Layout

| File | What it is |
|---|---|
| `00-namespace.yaml` | `inventory-store` namespace |
| `01-secret.yaml` | DB creds, JWT secrets, SMTP creds - **placeholder values, change them** |
| `02-configmap.yaml` | Non-secret config: ports, inter-service URLs, CORS origins, SMTP host, rate limits, etc. |
| `03-mysql-init-configmap.yaml` | Schema/seed SQL, embedded as a snapshot of `inventory-management/shared/database/schema.sql` |
| `04-mysql.yaml` | MySQL headless Service + StatefulSet + PVC (mounts the ConfigMap above at `/docker-entrypoint-initdb.d`) |
| `05`-`12` | One file each for auth / product / inventory / order / supplier / analytics / notification / file services (Deployment + Service; file-service also gets a PVC for uploads) |
| `13-api-gateway.yaml` | API gateway Deployment + Service |
| `14-frontend.yaml` | Frontend (nginx + built SPA) Deployment + Service |
| `15-ingress.yaml` | Ingress routing a hostname to the frontend Service |
| `16-hpa.yaml` | HorizontalPodAutoscalers for api-gateway, product-service, inventory-service |
| `kustomization.yaml` | Optional - only useful for its `images:` list (retarget every image to your registry/tag from one place). Not required to apply. |

Every backend Deployment uses `envFrom: [configMapRef: backend-config, secretRef: backend-secrets]`,
mirroring the `x-backend-env` YAML anchor in `docker-compose.yml` - so all services see the same
env var set docker-compose gives them, just sourced from ConfigMap/Secret instead of inline.

## Before applying anywhere real

1. **Secrets** (`01-secret.yaml`): replace `DB_PASSWORD`, `MYSQL_ROOT_PASSWORD`, `JWT_SECRET`,
   `JWT_REFRESH_SECRET`, `SMTP_USER`, `SMTP_PASS`. Consider managing this file with Sealed
   Secrets / External Secrets Operator / SOPS instead of committing real values.
2. **CORS** (`02-configmap.yaml` → `ALLOWED_ORIGINS`): set to your real frontend origin(s).
   `NODE_ENV=production` disables the gateway's built-in localhost dev-origin fallback (see
   `api-gateway/src/app.js`), so this must be correct or the frontend will hit CORS errors exactly
   like the ones this repo's Docker CORS fix addressed.
3. **Ingress host** (`15-ingress.yaml`): replace `inventory.example.com`, and either point
   `secretName` at a real TLS secret / cert-manager `Issuer`, or delete the `tls:` block.
4. **Images**: build and push each service, then either edit each Deployment's `image:` field
   directly, or use `kustomization.yaml`'s `images:` list to retarget all of them at once (see
   below). Nothing pulls from a public registry by default.
5. **Storage**: `04-mysql.yaml` and `12-file-service.yaml` request `ReadWriteOnce` PVCs with no
   `storageClassName` set, so they use the cluster's default StorageClass. Set one explicitly if
   your cluster doesn't have a default, or if you need a specific class (e.g. SSD-backed).

## Building and pushing images

Each service builds from `inventory-management/` as the context (matching `docker-compose.yml`):

```bash
cd inventory-management
for svc in auth-service product-service inventory-service order-service \
           supplier-service analytics-service notification-service file-service; do
  docker build -t YOUR_REGISTRY/inventory-$svc:1.0.0 -f services/$svc/Dockerfile .
  docker push YOUR_REGISTRY/inventory-$svc:1.0.0
done

docker build -t YOUR_REGISTRY/inventory-api-gateway:1.0.0 -f api-gateway/Dockerfile .
docker push YOUR_REGISTRY/inventory-api-gateway:1.0.0

cd ../inventory-frontend
docker build -t YOUR_REGISTRY/inventory-frontend:1.0.0 .
docker push YOUR_REGISTRY/inventory-frontend:1.0.0
```

Then update `k8s/kustomization.yaml`'s `images:` list, e.g.:

```yaml
images:
  - name: inventory-store/auth-service
    newName: YOUR_REGISTRY/inventory-auth-service
    newTag: "1.0.0"
  # ...repeat for each service
```

## Applying (when you're ready)

Every file is a complete, self-contained manifest, so plain `kubectl apply -f` works:

```bash
kubectl apply -f k8s/
kubectl -n inventory-store get pods -w
```

Or, if you edited `kustomization.yaml`'s `images:` list to point at your registry:

```bash
kubectl apply -k k8s/
```

To preview the rendered YAML without applying anything: `kubectl kustomize k8s/` (or just read the
files directly - there's no templating, what you see is what gets applied).

## Notes

- **Service naming matches docker-compose on purpose.** `inventory-frontend/nginx.conf` proxies
  `/api/` to `http://api-gateway:3000/api/`, and the ConfigMap's inter-service URLs
  (`AUTH_SERVICE_URL`, etc.) use the same short names - so Kubernetes' in-namespace DNS resolves
  them exactly like docker-compose's network aliases did. Don't rename these Services without
  updating both places.
- **Seeded login** (from `schema.sql`, same as the Docker Compose setup):
  `admin@inventoryms.com` / `Admin@123456`. Rotate this after first login on any real deployment.
- **file-service is single-replica** because uploads live on a `ReadWriteOnce` PVC. Scale it by
  moving to an RWX StorageClass or to object storage (S3/GCS/MinIO) - not in scope here.
- **If `inventory-management/shared/database/schema.sql` changes**, regenerate
  `03-mysql-init-configmap.yaml` (command in that file's header comment) so the two stay in sync -
  it's a snapshot, not a live reference.
- **Rate limiting**: `RATE_LIMIT_MAX_REQUESTS`/`RATE_LIMIT_WINDOW_MS` in the ConfigMap are the same
  production defaults as `docker-compose.yml` (100 req/15min per IP at the gateway). Raise them the
  same way the `testing/` suite does for Docker if you need to load-test against this cluster.
- **No NetworkPolicies or PodDisruptionBudgets** are included - add them if your cluster's threat
  model or availability requirements call for it; kept out here to match the scope of what
  docker-compose.yml already expresses.
