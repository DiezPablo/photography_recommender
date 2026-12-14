# Rasante en k3s

```bash
kubectl create namespace rasante-k3s
openssl rand -hex 24 | tr -d '\n' | kubectl -n rasante-k3s create secret generic postgres --from-file=password=/dev/stdin
```

El despliegue (construir, importar en k3s y aplicar `k8s/rasante.yaml` sustituyendo `IMAGEN`) lo hace
`/srv/rasante/desplegar-k3s.sh` en el servidor.

**Pendiente:** PostgreSQL no arranca en `p10`: el perfil AppArmor por defecto de containerd deniega las señales
entre sus procesos (`could not signal for checkpoint: Permission denied`).
