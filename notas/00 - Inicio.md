---
tipo: indice
creado: 2026-11-16
---

# Optimizador de PC (nombre provisorio)

App de escritorio para **Windows** que le muestra a gente que no sabe de computadoras qué está consumiendo su PC y la ayuda a sacar lo que sobra, sin riesgo.

**Stack:** Tauri 2 · Rust · React + TS + Tailwind · GitHub Actions
**Repo:** https://github.com/Jjonathanpp/rust-optimazer (público)

## Notas
- [[01 - Requisitos]]: problema, usuario, promesa, alcance, RF y RNF
- [[02 - Backlog]]: épicas, historias y tareas con su estado
- [[03 - Decisiones técnicas]]: qué elegí y por qué
- `Conversaciones/`: un registro por sesión de trabajo (`AAAA-MM-DD-tema.md`)

## Estructura de la carpeta
```
~/optimizador-pc/
├── notas/   ← esta bóveda de Obsidian
└── app/     ← el código: nucleo/ (Rust), src-tauri/ (Tauri), src/ (React)
```

## Próximo paso
1. Mergear el PR con el MVP cuando el CI esté en verde.
2. T-1.1.4: instalar las dependencias de Tauri en Linux y abrir la app.
3. T-1.2.1 a T-1.2.3: VM con Windows 11 y probar el instalador del CI.
