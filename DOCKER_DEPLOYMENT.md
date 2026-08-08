# Docker Deployment

Run the full inventory stack with one command from this folder:

```bash
docker compose up --build
```

Open the app at:

```text
http://localhost:8080
```

The frontend uses same-origin `/api/...` requests in Docker. nginx forwards those requests to the API gateway container.

The API gateway is also exposed at:

```text
http://localhost:3000/health
```

MySQL is exposed on `localhost:3307` and is initialized from `inventory-management/shared/database/schema.sql` on the first run. The default seeded login is:

```text
Email: admin@inventoryms.com
Password: Admin@123456
```

Useful commands:

```bash
docker compose ps
docker compose logs -f api-gateway
docker compose down
docker compose down -v
```

`docker compose down -v` removes the MySQL and upload volumes, so it resets the database and uploaded files.

Before production deployment, change the compose secrets for `JWT_SECRET`, `JWT_REFRESH_SECRET`, `MYSQL_ROOT_PASSWORD`, `MYSQL_PASSWORD`, and SMTP values.
