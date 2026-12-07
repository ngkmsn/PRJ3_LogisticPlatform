# syntax=docker/dockerfile:1.7
#
# One image recipe for every backend service. Pick the service with --build-arg SERVICE=<module>,
# e.g. SERVICE=order-service. docker-compose.yml builds all five with the "app" profile.
#
# The build stage compiles the whole Maven reactor once; BuildKit reuses it for every service
# because its instructions and inputs are identical, so a full `docker compose build` runs Maven
# a single time. Nothing on the host is needed except Docker.

# ---------------------------------------------------------------------------------------------
# Build: JDK 21 + Maven, packages every module (tests run in CI, not here)
# ---------------------------------------------------------------------------------------------
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /workspace

COPY pom.xml ./
COPY shared ./shared
COPY services ./services

RUN --mount=type=cache,target=/root/.m2 \
    mvn -B -q -DskipTests package

# ---------------------------------------------------------------------------------------------
# Runtime: JRE 21 with one service's Quarkus fast-jar
# ---------------------------------------------------------------------------------------------
FROM eclipse-temurin:21-jre AS runtime
ARG SERVICE

RUN apt-get update \
    && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --system --uid 185 --home-dir /app quarkus

WORKDIR /app
COPY --from=build --chown=185 /workspace/services/${SERVICE}/target/quarkus-app/ /app/

USER 185
ENV JAVA_OPTS="-XX:MaxRAMPercentage=75 -Djava.util.logging.manager=org.jboss.logmanager.LogManager"
ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar /app/quarkus-run.jar"]
