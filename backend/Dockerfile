# Backend Dockerfile (Spring Boot)

FROM maven:3.9.6-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
# Copy only pom first to cache deps
RUN mvn -B -f pom.xml dependency:go-offline
COPY src ./src
RUN mvn -B -f pom.xml package -DskipTests

FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java","-jar","/app/app.jar"]
