#!/bin/bash
# Local PostgreSQL (port 5433) and Redis (port 6380) for inboxly, inside WSL Ubuntu.
# Keep this running while the app runs: WSL shuts Ubuntu down when nothing is using it.
service postgresql start
service redis-server start
echo "Postgres on localhost:5433 and Redis on localhost:6380 are running. Keep this tab open."
exec sleep infinity
