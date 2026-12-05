# Imagen del backend para desplegar (Render, Koyeb, Cloud Run...). Se construye desde la carpeta backend/.
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -B -q dependency:go-offline
COPY src ./src
RUN mvn -B -q package -DskipTests

FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
# Hora de Mexico (la app usa la hora del servidor) y poca memoria para planes gratuitos de 512 MB
ENV TZ=America/Mexico_City \
    JAVA_TOOL_OPTIONS="-Duser.timezone=America/Mexico_City -Xmx300m -XX:+UseSerialGC"
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
