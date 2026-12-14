#!/bin/sh
set -e

# ./data is a bind mount created on the NAS, usually owned by root.
# Start as root, hand the folder to the unprivileged "node" user, then drop privileges.
mkdir -p /data
if ! chown -R node:node /data; then
	echo "Waarschuwing: kon de eigenaar van /data niet aanpassen." >&2
	echo "Voer op de NAS uit: sudo chown -R 1000:1000 data" >&2
fi

exec setpriv --reuid=node --regid=node --init-groups "$@"
