# Balín ⚽

Mascota virtual de escritorio hecha con Electron: un balón de fútbol tierno que rebota por tu pantalla.

## Requisitos

- Windows
- [Node.js](https://nodejs.org)

## Instalación y uso

```
npm install
npm start
```

## Compilar el instalador

```
npm install -D electron-builder
npx electron-builder --win
```

El instalador queda en `dist/`.

## Cómo jugar

| Acción | Resultado |
|---|---|
| Clic | Lo pateas |
| Arrastrar y soltar | Lo lanzas |
| Pasar el cursor de lado a lado | Lo acaricias |
| Clic derecho o icono junto al reloj | Abre el menú |

## Estados de ánimo

| Ánimo | Cuándo |
|---|---|
| Feliz | Mientras usas el teclado o el ratón |
| Aburrido | Tras 1 minuto sin actividad |
| Con sueño | Tras 20 minutos sin jugar con él |
| Dormido | Tras 25 minutos sin jugar, o desde el menú |

Además, tras una hora de trabajo te sugiere descansar.

## Personalización

- Frases: `src/phrases.js`
- Tiempos de ánimo: `src/mood.js`

## Estructura

```
src/
  main.js      ventana, menú, bandeja y guardado
  preload.js   puente entre la app y la ventana
  pet.js       física, interacción y comportamiento
  draw.js      dibujo del balón y sus expresiones
  phrases.js   frases
  mood.js      reglas de ánimo
test/          pruebas
```

## Pruebas

```
npm test
```



## Datos y privacidad

Funciona sin internet. Solo detecta si hay actividad, no lo que escribes. El cariño y los ajustes se guardan en `%APPDATA%\mascota-virtual\balon.json`.

## Limitaciones

Solo se mueve en la pantalla principal.
