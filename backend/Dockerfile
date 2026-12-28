# Imagen de desarrollo. La de producción se definirá en la etapa de despliegue.
FROM python:3.13-slim-trixie

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

# GeoDjango necesita GDAL, GEOS y PROJ; gdal-bin instala los tres.
RUN apt-get update \
    && apt-get install -y --no-install-recommends gdal-bin \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

RUN useradd --create-home spot
USER spot

EXPOSE 8000
CMD ["python", "manage.py", "runserver", "0.0.0.0:8000"]
