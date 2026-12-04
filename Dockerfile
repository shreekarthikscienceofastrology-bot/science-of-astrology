FROM eclipse-temurin:21-jdk AS build

WORKDIR /workspace
COPY src/AstrologyServer.java ./src/AstrologyServer.java
RUN mkdir -p /out && javac -encoding UTF-8 -d /out src/AstrologyServer.java

FROM eclipse-temurin:21-jre

WORKDIR /app
COPY --from=build /out ./bin
COPY . .
RUN mkdir -p /app/data

EXPOSE 10000
CMD ["java", "-cp", "/app/bin", "AstrologyServer"]
