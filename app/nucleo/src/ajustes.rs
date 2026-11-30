//! Ajustes de Windows: apagar lo que corre de fondo, la IA y el envío de datos.
//!
//! Cada ajuste es un dato de `ajustes.json`. La parte pura (estado, qué
//! escribir al aplicar o deshacer, el respaldo) se decide acá y tiene tests;
//! leer y escribir el registro es trabajo de `win`.
//!
//! Garantías: antes de cambiar un valor se guarda el original; deshacer lo deja
//! como estaba (si no existía, lo borra); aplicar dos veces da lo mismo.

use crate::{Error, Resultado, catalogo::Semaforo, win};
use serde::{Deserialize, Serialize};
use std::{
    collections::BTreeMap,
    fs,
    path::{Path, PathBuf},
    sync::LazyLock,
};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Raiz {
    /// HKEY_CURRENT_USER: solo la persona que usa la app. No necesita admin.
    Usuario,
    /// HKEY_LOCAL_MACHINE: toda la PC. Necesita administrador.
    Equipo,
}

/// Un valor DWORD del registro y el dato que deja el ajuste.
#[derive(Debug, Clone, PartialEq, Eq, Deserialize)]
pub struct Cambio {
    pub raiz: Raiz,
    pub clave: String,
    pub valor: String,
    pub dato: u32,
}

impl Cambio {
    fn llave(&self) -> String {
        format!("{:?}|{}|{}", self.raiz, self.clave, self.valor).to_lowercase()
    }
}

/// Qué hace el ajuste.
#[derive(Debug, Clone, Deserialize)]
#[serde(tag = "tipo", rename_all = "lowercase")]
pub enum Accion {
    /// Escribe valores en el registro.
    Registro { cambios: Vec<Cambio> },
    /// Desinstala una app de la Tienda; para volver, se abre la Tienda.
    App { paquete: String, tienda: String },
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Categoria {
    Ia,
    Fondo,
    Datos,
    Avanzado,
}

#[derive(Debug, Clone, Deserialize)]
pub struct Ajuste {
    pub id: String,
    pub categoria: Categoria,
    pub riesgo: Semaforo,
    pub mejora: String,
    pub nombre: String,
    pub explicacion: String,
    #[serde(default)]
    pub nota: Option<String>,
    #[serde(flatten)]
    pub accion: Accion,
}

impl Ajuste {
    /// Necesita administrador si cambia algo de toda la PC.
    pub fn requiere_admin(&self) -> bool {
        match &self.accion {
            Accion::Registro { cambios } => cambios.iter().any(|c| c.raiz == Raiz::Equipo),
            // Las apps de la Tienda se desinstalan para el usuario actual.
            Accion::App { .. } => false,
        }
    }
}

static CATALOGO: LazyLock<Vec<Ajuste>> =
    LazyLock::new(|| serde_json::from_str(include_str!("ajustes.json")).expect("ajustes.json inválido"));

pub fn catalogo() -> &'static [Ajuste] {
    &CATALOGO
}

pub fn buscar(id: &str) -> Resultado<&'static Ajuste> {
    catalogo().iter().find(|a| a.id == id).ok_or_else(|| Error::NoEncontrado(id.to_string()))
}

/// Cómo está un ajuste en esta PC.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum Estado {
    Aplicado,
    NoAplicado,
    /// Algunos valores sí y otros no (por ejemplo, Windows revirtió uno).
    Parcial,
    /// No se puede saber o no existe en esta PC (por ejemplo, fuera de Windows).
    NoAplica,
}

/// Estado de un ajuste de registro según lo que hay escrito hoy.
pub fn estado_registro(cambios: &[Cambio], leer: impl Fn(&Cambio) -> Option<u32>) -> Estado {
    let aplicados = cambios.iter().filter(|c| leer(c) == Some(c.dato)).count();
    match aplicados {
        0 => Estado::NoAplicado,
        n if n == cambios.len() => Estado::Aplicado,
        _ => Estado::Parcial,
    }
}

/// Una operación sobre el registro.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Escritura {
    Poner { raiz: Raiz, clave: String, valor: String, dato: u32 },
    Borrar { raiz: Raiz, clave: String, valor: String },
}

impl Escritura {
    /// El valor del registro que toca.
    pub fn valor(&self) -> &str {
        match self {
            Escritura::Poner { valor, .. } | Escritura::Borrar { valor, .. } => valor,
        }
    }
}

/// Después de escribir se relee: solo cuenta como hecho lo que de verdad quedó.
/// Así la app nunca dice «Listo» si Windows (o una directiva) no tomó el cambio.
pub fn todo_quedo_escrito(escrituras: &[Escritura], leer: impl Fn(&Escritura) -> Option<u32>) -> bool {
    escrituras.iter().all(|e| match e {
        Escritura::Poner { dato, .. } => leer(e) == Some(*dato),
        Escritura::Borrar { .. } => leer(e).is_none(),
    })
}

/// Los valores originales de lo que cambió la app: `None` si no existían.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
pub struct Respaldo {
    originales: BTreeMap<String, Option<u32>>,
}

impl Respaldo {
    /// Si el archivo no existe, el respaldo está vacío.
    pub fn cargar(ruta: &Path) -> Resultado<Respaldo> {
        match fs::read_to_string(ruta) {
            Ok(texto) => serde_json::from_str(&texto).map_err(|e| Error::Io(e.into())),
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(Respaldo::default()),
            Err(e) => Err(e.into()),
        }
    }

    /// Escribe en un archivo temporal y lo renombra: nunca queda a medias.
    pub fn guardar(&self, ruta: &Path) -> Resultado<()> {
        if let Some(carpeta) = ruta.parent() {
            fs::create_dir_all(carpeta)?;
        }
        let temporal = ruta.with_extension("tmp");
        let texto = serde_json::to_string_pretty(self).map_err(|e| Error::Io(e.into()))?;
        fs::write(&temporal, texto)?;
        fs::rename(&temporal, ruta)?;
        Ok(())
    }
}

/// Qué escribir para aplicar, y el respaldo con los originales que se pisan.
/// El primer original que se guardó nunca se reemplaza.
pub fn planear_aplicar(
    cambios: &[Cambio],
    leer: impl Fn(&Cambio) -> Option<u32>,
    respaldo: &Respaldo,
) -> (Vec<Escritura>, Respaldo) {
    let mut nuevo = respaldo.clone();
    let mut escrituras = Vec::new();
    for c in cambios {
        let actual = leer(c);
        if actual == Some(c.dato) {
            continue;
        }
        nuevo.originales.entry(c.llave()).or_insert(actual);
        escrituras.push(Escritura::Poner {
            raiz: c.raiz,
            clave: c.clave.clone(),
            valor: c.valor.clone(),
            dato: c.dato,
        });
    }
    (escrituras, nuevo)
}

/// Qué escribir para volver a los originales, y el respaldo sin esas entradas.
/// Lo que la app no cambió no se toca.
pub fn planear_deshacer(cambios: &[Cambio], respaldo: &Respaldo) -> (Vec<Escritura>, Respaldo) {
    let mut nuevo = respaldo.clone();
    let mut escrituras = Vec::new();
    for c in cambios {
        let Some(original) = nuevo.originales.remove(&c.llave()) else { continue };
        let (raiz, clave, valor) = (c.raiz, c.clave.clone(), c.valor.clone());
        escrituras.push(match original {
            Some(dato) => Escritura::Poner { raiz, clave, valor, dato },
            None => Escritura::Borrar { raiz, clave, valor },
        });
    }
    (escrituras, nuevo)
}

/// El nombre de un paquete de la Tienda solo puede tener letras, números y puntos.
pub fn paquete_valido(paquete: &str) -> bool {
    !paquete.is_empty() && paquete.chars().all(|c| c.is_ascii_alphanumeric() || c == '.')
}

// ---------------------------------------------------------------- el borde

/// Un ajuste como lo ve el frontend.
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Vista {
    pub id: String,
    pub nombre: String,
    pub explicacion: String,
    pub nota: Option<String>,
    pub categoria: Categoria,
    pub riesgo: Semaforo,
    pub mejora: String,
    /// `registro` o `app`: cambia cómo se muestra el control.
    pub tipo: &'static str,
    pub requiere_admin: bool,
    pub estado: Estado,
}

/// Aplica y deshace ajustes de verdad, guardando el respaldo en `respaldo`.
pub struct Ajustes {
    respaldo: PathBuf,
}

impl Ajustes {
    pub fn new(respaldo: PathBuf) -> Self {
        Ajustes { respaldo }
    }

    pub fn listar(&self) -> Vec<Vista> {
        catalogo().iter().map(|a| vista(a, estado(a))).collect()
    }

    /// Primero guarda el respaldo, después escribe: si se corta a la mitad,
    /// aplicar de nuevo termina el trabajo sin perder los originales.
    pub fn aplicar(&self, id: &str) -> Resultado<()> {
        let ajuste = self.preparar(id)?;
        match &ajuste.accion {
            Accion::Registro { cambios } => {
                let (escrituras, respaldo) =
                    planear_aplicar(cambios, leer, &Respaldo::cargar(&self.respaldo)?);
                respaldo.guardar(&self.respaldo)?;
                win::escribir(&escrituras)?;
                confirmar(&escrituras)
            }
            Accion::App { paquete, .. } => win::desinstalar_app(paquete),
        }
    }

    /// Primero escribe los originales, después los saca del respaldo.
    pub fn deshacer(&self, id: &str) -> Resultado<()> {
        let ajuste = self.preparar(id)?;
        match &ajuste.accion {
            Accion::Registro { cambios } => {
                let (escrituras, respaldo) = planear_deshacer(cambios, &Respaldo::cargar(&self.respaldo)?);
                win::escribir(&escrituras)?;
                // Si no quedó, el respaldo sigue igual y deshacer se puede reintentar.
                confirmar(&escrituras)?;
                respaldo.guardar(&self.respaldo)
            }
            Accion::App { tienda, .. } => win::abrir(tienda),
        }
    }

    fn preparar(&self, id: &str) -> Resultado<&'static Ajuste> {
        if !cfg!(windows) {
            return Err(Error::NoSoportado);
        }
        let ajuste = buscar(id)?;
        if ajuste.requiere_admin() && !win::es_admin() {
            return Err(Error::RequiereAdmin);
        }
        Ok(ajuste)
    }
}

fn leer(c: &Cambio) -> Option<u32> {
    win::leer_dword(c.raiz, &c.clave, &c.valor)
}

fn leer_escrito(e: &Escritura) -> Option<u32> {
    let (Escritura::Poner { raiz, clave, valor, .. } | Escritura::Borrar { raiz, clave, valor }) = e;
    win::leer_dword(*raiz, clave, valor)
}

fn confirmar(escrituras: &[Escritura]) -> Resultado<()> {
    if todo_quedo_escrito(escrituras, leer_escrito) { Ok(()) } else { Err(Error::NoSeAplico) }
}

fn estado(a: &Ajuste) -> Estado {
    if !cfg!(windows) {
        return Estado::NoAplica;
    }
    match &a.accion {
        Accion::Registro { cambios } => estado_registro(cambios, leer),
        Accion::App { paquete, .. } => match win::app_instalada(paquete) {
            Ok(true) => Estado::NoAplicado,
            Ok(false) => Estado::Aplicado,
            Err(_) => Estado::NoAplica,
        },
    }
}

fn vista(a: &Ajuste, estado: Estado) -> Vista {
    Vista {
        id: a.id.clone(),
        nombre: a.nombre.clone(),
        explicacion: a.explicacion.clone(),
        nota: a.nota.clone(),
        categoria: a.categoria,
        riesgo: a.riesgo,
        mejora: a.mejora.clone(),
        tipo: match a.accion {
            Accion::Registro { .. } => "registro",
            Accion::App { .. } => "app",
        },
        requiere_admin: a.requiere_admin(),
        estado,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::{cell::RefCell, collections::HashMap, collections::HashSet};

    fn cambio(valor: &str, dato: u32) -> Cambio {
        Cambio { raiz: Raiz::Usuario, clave: r"SOFTWARE\Prueba".into(), valor: valor.into(), dato }
    }

    /// Un registro de mentira en memoria.
    struct Registro(RefCell<HashMap<String, u32>>);

    impl Registro {
        fn con(valores: &[(&str, u32)]) -> Self {
            let c = |v: &str| cambio(v, 0).llave();
            Registro(RefCell::new(valores.iter().map(|(v, d)| (c(v), *d)).collect()))
        }
        fn leer(&self, c: &Cambio) -> Option<u32> {
            self.0.borrow().get(&c.llave()).copied()
        }
        fn escribir(&self, escrituras: &[Escritura]) {
            for e in escrituras {
                match e {
                    Escritura::Poner { raiz, clave, valor, dato } => {
                        let c =
                            Cambio { raiz: *raiz, clave: clave.clone(), valor: valor.clone(), dato: *dato };
                        self.0.borrow_mut().insert(c.llave(), *dato);
                    }
                    Escritura::Borrar { raiz, clave, valor } => {
                        let c = Cambio { raiz: *raiz, clave: clave.clone(), valor: valor.clone(), dato: 0 };
                        self.0.borrow_mut().remove(&c.llave());
                    }
                }
            }
        }
    }

    #[test]
    fn solo_se_da_por_hecho_lo_que_se_lee_de_vuelta() {
        let poner = |valor: &str, dato| Escritura::Poner {
            raiz: Raiz::Usuario,
            clave: "K".into(),
            valor: valor.into(),
            dato,
        };
        let borrar =
            |valor: &str| Escritura::Borrar { raiz: Raiz::Usuario, clave: "K".into(), valor: valor.into() };
        let registro = Registro::con(&[("A", 1), ("B", 7)]);
        let leer = |e: &Escritura| registro.leer(&cambio(e.valor(), 0));

        assert!(todo_quedo_escrito(&[poner("A", 1), borrar("C")], leer));
        // Windows (o una directiva) dejó otro valor: no quedó.
        assert!(!todo_quedo_escrito(&[poner("B", 1)], leer));
        // Se pidió borrar, pero el valor sigue ahí.
        assert!(!todo_quedo_escrito(&[borrar("A")], leer));
        assert!(todo_quedo_escrito(&[], leer));
    }

    #[test]
    fn el_estado_sale_de_lo_que_hay_escrito() {
        let cambios = [cambio("A", 0), cambio("B", 1)];
        assert_eq!(
            estado_registro(&cambios, |c| Registro::con(&[("A", 0), ("B", 1)]).leer(c)),
            Estado::Aplicado
        );
        assert_eq!(estado_registro(&cambios, |c| Registro::con(&[("A", 5)]).leer(c)), Estado::NoAplicado);
        assert_eq!(estado_registro(&cambios, |c| Registro::con(&[("A", 0)]).leer(c)), Estado::Parcial);
    }

    #[test]
    fn aplicar_escribe_lo_que_falta_y_guarda_los_originales() {
        let reg = Registro::con(&[("A", 1), ("B", 0)]);
        let cambios = [cambio("A", 0), cambio("B", 0), cambio("C", 0)];

        let (escrituras, respaldo) = planear_aplicar(&cambios, |c| reg.leer(c), &Respaldo::default());

        assert_eq!(escrituras.len(), 2, "B ya estaba bien: no se escribe");
        assert_eq!(respaldo.originales.get(&cambio("A", 0).llave()), Some(&Some(1)));
        assert_eq!(respaldo.originales.get(&cambio("C", 0).llave()), Some(&None), "C no existía");
        assert!(!respaldo.originales.contains_key(&cambio("B", 0).llave()));
    }

    #[test]
    fn aplicar_dos_veces_no_escribe_nada_la_segunda_ni_pisa_el_original() {
        let reg = Registro::con(&[("A", 1)]);
        let cambios = [cambio("A", 0)];
        let (escrituras, respaldo) = planear_aplicar(&cambios, |c| reg.leer(c), &Respaldo::default());
        reg.escribir(&escrituras);

        let (otra_vez, respaldo2) = planear_aplicar(&cambios, |c| reg.leer(c), &respaldo);

        assert!(otra_vez.is_empty());
        assert_eq!(respaldo2, respaldo);
    }

    #[test]
    fn aplicar_y_deshacer_deja_todo_como_estaba() {
        let reg = Registro::con(&[("A", 1)]);
        let antes = reg.0.borrow().clone();
        let cambios = [cambio("A", 0), cambio("C", 0)];

        let (escrituras, respaldo) = planear_aplicar(&cambios, |c| reg.leer(c), &Respaldo::default());
        reg.escribir(&escrituras);
        let (deshacer, respaldo) = planear_deshacer(&cambios, &respaldo);
        reg.escribir(&deshacer);

        assert_eq!(*reg.0.borrow(), antes, "A vuelve a 1 y C, que no existía, se borra");
        assert_eq!(respaldo, Respaldo::default());
    }

    #[test]
    fn deshacer_no_toca_lo_que_la_app_no_cambio() {
        let (escrituras, _) = planear_deshacer(&[cambio("A", 0)], &Respaldo::default());
        assert!(escrituras.is_empty());
    }

    #[test]
    fn el_respaldo_se_guarda_y_se_vuelve_a_leer() {
        let dir = tempfile::tempdir().unwrap();
        let ruta = dir.path().join("respaldo.json");
        assert_eq!(Respaldo::cargar(&ruta).unwrap(), Respaldo::default(), "sin archivo: vacío");

        let reg = Registro::con(&[("A", 7)]);
        let (_, respaldo) =
            planear_aplicar(&[cambio("A", 0), cambio("B", 0)], |c| reg.leer(c), &Respaldo::default());
        respaldo.guardar(&ruta).unwrap();

        assert_eq!(Respaldo::cargar(&ruta).unwrap(), respaldo);
    }

    #[test]
    fn un_respaldo_roto_es_un_error_y_no_se_ignora() {
        let dir = tempfile::tempdir().unwrap();
        let ruta = dir.path().join("respaldo.json");
        fs::write(&ruta, "{esto no es json").unwrap();
        assert!(Respaldo::cargar(&ruta).is_err());
    }

    #[test]
    fn el_catalogo_es_coherente() {
        let ids: HashSet<_> = catalogo().iter().map(|a| a.id.as_str()).collect();
        assert_eq!(ids.len(), catalogo().len(), "ids repetidos");
        let mut valores = HashSet::new();
        for a in catalogo() {
            assert!(!a.nombre.is_empty() && !a.explicacion.is_empty(), "{}", a.id);
            match &a.accion {
                Accion::Registro { cambios } => {
                    assert!(!cambios.is_empty(), "{}", a.id);
                    for c in cambios {
                        assert!(valores.insert(c.llave()), "{} repite {}", a.id, c.valor);
                    }
                }
                Accion::App { paquete, .. } => assert!(paquete_valido(paquete), "{}", a.id),
            }
        }
    }

    #[test]
    fn necesita_admin_solo_lo_que_cambia_toda_la_pc() {
        assert!(buscar("widgets").unwrap().requiere_admin());
        assert!(buscar("paint-ia").unwrap().requiere_admin());
        assert!(!buscar("id-publicidad").unwrap().requiere_admin());
        assert!(!buscar("copilot").unwrap().requiere_admin());
        assert!(matches!(buscar("no-existe"), Err(Error::NoEncontrado(_))));
    }

    #[test]
    fn un_nombre_de_paquete_raro_no_es_valido() {
        assert!(paquete_valido("Microsoft.Copilot"));
        assert!(!paquete_valido("Microsoft.Copilot; Remove-Item C:\\"));
        assert!(!paquete_valido(""));
    }

    #[cfg(not(windows))]
    #[test]
    fn fuera_de_windows_no_aplica_ni_toca_nada() {
        let dir = tempfile::tempdir().unwrap();
        let ajustes = Ajustes::new(dir.path().join("respaldo.json"));
        assert!(ajustes.listar().iter().all(|v| v.estado == Estado::NoAplica));
        assert!(matches!(ajustes.aplicar("id-publicidad"), Err(Error::NoSoportado)));
        assert!(!dir.path().join("respaldo.json").exists());
    }

    #[cfg(windows)]
    #[test]
    fn aplicar_y_deshacer_un_ajuste_de_usuario_en_el_registro_real() {
        let dir = tempfile::tempdir().unwrap();
        let ajustes = Ajustes::new(dir.path().join("respaldo.json"));
        let Accion::Registro { cambios } = &buscar("recall").unwrap().accion else {
            panic!("recall es de registro")
        };
        let antes = leer(&cambios[0]);

        ajustes.aplicar("recall").unwrap();
        assert_eq!(leer(&cambios[0]), Some(1));
        assert_eq!(estado(buscar("recall").unwrap()), Estado::Aplicado);

        ajustes.deshacer("recall").unwrap();
        assert_eq!(leer(&cambios[0]), antes, "deshacer deja el valor como estaba");
    }
}
