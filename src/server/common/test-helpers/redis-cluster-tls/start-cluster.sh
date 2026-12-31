#!/bin/sh
set -e

tls_args="--tls-cert-file /tls/cert.pem --tls-key-file /tls/key.pem --tls-ca-cert-file /tls/cert.pem"

for port in 6379 6380 6381; do
  redis-server --port 0 --tls-port "$port" $tls_args \
    --tls-auth-clients no --tls-cluster yes \
    --cluster-enabled yes --cluster-config-file "nodes-$port.conf" \
    --cluster-announce-ip 127.0.0.1 \
    --dir /data --logfile "/data/$port.log" --daemonize yes
done

cli() {
  redis-cli --tls --cacert /tls/cert.pem "$@"
}

for port in 6379 6380 6381; do
  until cli -p "$port" ping > /dev/null 2>&1; do sleep 0.2; done
done

cli -p 6379 --cluster create 127.0.0.1:6379 127.0.0.1:6380 127.0.0.1:6381 \
  --cluster-replicas 0 --cluster-yes

for port in 6379 6380 6381; do
  until cli -p "$port" cluster info | grep -q cluster_state:ok; do sleep 0.2; done
done

echo "Redis cluster ready"
tail -f /data/6379.log
