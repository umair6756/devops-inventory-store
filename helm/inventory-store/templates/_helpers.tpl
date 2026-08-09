{{/*
Chart name and version, used in the `helm.sh/chart` label.
*/}}
{{- define "inventory-store.chart" -}}
{{- printf "%s-%s" .Chart.Name .Chart.Version | replace "+" "_" | trunc 63 | trimSuffix "-" -}}
{{- end -}}

{{/*
Standard labels applied to every resource's metadata.labels.
Note: these are NOT used as Deployment/Service selectors (see
inventory-store.selectorLabels) - selectors must stay stable across upgrades,
and here they intentionally key off the fixed service name (see values.yaml's
comment on `services.*.name`) rather than the release name.
*/}}
{{- define "inventory-store.labels" -}}
helm.sh/chart: {{ include "inventory-store.chart" . }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
app.kubernetes.io/instance: {{ .Release.Name }}
app.kubernetes.io/part-of: inventory-store
{{- end -}}

{{/*
Selector labels for a component. Pass the component's short name (e.g. "auth-service").
*/}}
{{- define "inventory-store.selectorLabels" -}}
app: {{ . }}
{{- end -}}
