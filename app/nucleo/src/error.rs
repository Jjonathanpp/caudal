use serde::{Serialize, ser::SerializeStruct};

/// Errores que llegan al frontend. El mensaje ya está pensado para mostrarse
/// tal cual a una persona que no sabe de computadoras.
#[derive(Debug, thiserror::Error)]
pub enum Error {
    #[error("«{0}» es parte de Windows y no se puede cerrar ni desactivar.")]
    Protegido(String),
    #[error("Este cambio necesita permisos de administrador.")]
    RequiereAdmin,
    #[error("No se encontró «{0}». Puede que ya se haya cerrado.")]
    NoEncontrado(String),
    #[error("Esta función solo está disponible en Windows.")]
    NoSoportado,
    #[error(
        "Windows no tomó el cambio: quedó como estaba. Puede que una configuración de tu PC (por ejemplo, de tu trabajo o tu escuela) lo esté bloqueando."
    )]
    NoSeAplico,
    #[error("No se pudo leer el estado de la PC: {0}")]
    Sistema(String),
    #[error("No se pudo completar la acción: {0}")]
    Io(#[from] std::io::Error),
}

impl Error {
    /// Código estable para que el frontend decida qué ofrecer (por ejemplo,
    /// «Abrir como administrador») sin comparar textos.
    pub fn codigo(&self) -> &'static str {
        match self {
            Error::Protegido(_) => "protegido",
            Error::RequiereAdmin => "requiereAdmin",
            Error::NoEncontrado(_) => "noEncontrado",
            Error::NoSoportado => "noSoportado",
            Error::NoSeAplico => "noSeAplico",
            Error::Sistema(_) => "sistema",
            Error::Io(_) => "io",
        }
    }
}

/// Llega al frontend como `{ codigo, mensaje }`.
impl Serialize for Error {
    fn serialize<S: serde::Serializer>(&self, s: S) -> Result<S::Ok, S::Error> {
        let mut e = s.serialize_struct("Error", 2)?;
        e.serialize_field("codigo", self.codigo())?;
        e.serialize_field("mensaje", &self.to_string())?;
        e.end()
    }
}

pub type Resultado<T> = Result<T, Error>;

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn se_serializa_con_un_codigo_estable_y_el_mensaje_para_la_persona() {
        let json = serde_json::to_value(Error::RequiereAdmin).unwrap();
        assert_eq!(json["codigo"], "requiereAdmin");
        assert_eq!(json["mensaje"], "Este cambio necesita permisos de administrador.");
        let json = serde_json::to_value(Error::Protegido("Explorador".into())).unwrap();
        assert_eq!(json["codigo"], "protegido");
        assert_eq!(serde_json::to_value(Error::NoSeAplico).unwrap()["codigo"], "noSeAplico");
    }
}
