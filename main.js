var __getOwnPropNames = Object.getOwnPropertyNames;
var __commonJS = (cb, mod) => function __require() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};

// src/core.js
var require_core = __commonJS({
  "src/core.js"(exports2, module2) {
    (function(global) {
      "use strict";
      var KEY = "tr_";
      function uid(prefix) {
        return (prefix || "id") + "_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
      }
      function dateString(d) {
        var x = d ? new Date(d) : /* @__PURE__ */ new Date();
        return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0");
      }
      function addDays(iso, n) {
        var d = /* @__PURE__ */ new Date(iso + "T12:00:00");
        d.setDate(d.getDate() + n);
        return dateString(d);
      }
      function normCategoria(v) {
        var s = String(v == null ? "" : v).trim();
        var m = s.match(/^\[\[([^\]|]+)(?:\|[^\]]+)?\]\]$/);
        if (m) s = m[1];
        return s.replace(/^["']+|["']+$/g, "").trim();
      }
      function normName(v) {
        if (!v) return "";
        var s = String(v).trim();
        var m = s.match(/^\[\[([^\]|]+)(?:\|[^\]]+)?\]\]$/);
        if (m) return m[1].trim();
        return s.replace(/^["']|["']$/g, "");
      }
      function noteTitle(path) {
        var s = String(path || "").replace(/\\/g, "/");
        s = s.slice(s.lastIndexOf("/") + 1).replace(/\.md$/i, "");
        return s.trim();
      }
      function asList(v) {
        if (v == null || v === "") return [];
        if (Array.isArray(v)) return v.map(normName).filter(Boolean);
        return [normName(v)].filter(Boolean);
      }
      function normalizeState(raw) {
        var s = raw && typeof raw === "object" ? raw : {};
        return {
          version: 1,
          cursos: Array.isArray(s.cursos) ? s.cursos : [],
          modulos: Array.isArray(s.modulos) ? s.modulos : [],
          aulas: Array.isArray(s.aulas) ? s.aulas : [],
          sessoes: Array.isArray(s.sessoes) ? s.sessoes : [],
          flashcards: Array.isArray(s.flashcards) ? s.flashcards : [],
          config: Object.assign({
            pastas: [
              "Brain/Estudos/Tarefas - Cursos/Note Tarefas - Cursos",
              "Concursos"
            ],
            pastasCursos: [
              "Brain/Estudos/Cursos/Note Cursos",
              "Concursos"
            ],
            pastaNotas: "Brain/Estudos/Tarefas - Cursos/Note Tarefas - Cursos",
            cursosExcluidos: Array.isArray(s.config && s.config.cursosExcluidos) ? s.config.cursosExcluidos : [],
            tema: "bobina",
            ultimaSync: null
          }, s.config || {})
        };
      }
      function LabData(host) {
        this.host = host || {};
        this.state = normalizeState(
          typeof this.host.loadData === "function" ? this.host.loadData() : null
        );
      }
      LabData.prototype.save = function() {
        if (typeof this.host.saveData === "function") this.host.saveData(this.state);
        return this.state;
      };
      LabData.prototype.findCurso = function(id) {
        return this.state.cursos.find(function(c) {
          return c.id === id;
        }) || null;
      };
      LabData.prototype.findModulo = function(id) {
        return this.state.modulos.find(function(m) {
          return m.id === id;
        }) || null;
      };
      LabData.prototype.findAula = function(id) {
        return this.state.aulas.find(function(a) {
          return a.id === id;
        }) || null;
      };
      LabData.prototype.ensureCurso = function(nome, origem) {
        nome = normName(nome);
        if (nome.indexOf("/") > -1) {
          nome = nome.split("/").pop().replace(/\.md$/i, "").trim();
        }
        if (!nome) return null;
        var excluidos = this.state.config.cursosExcluidos || [];
        if (origem !== "manual" && excluidos.indexOf(nome) > -1) return null;
        if (origem === "manual" && excluidos.indexOf(nome) > -1) {
          this.state.config.cursosExcluidos = excluidos.filter(function(x) {
            return x !== nome;
          });
          if (typeof this.host.persistirExcluidos === "function") {
            this.host.persistirExcluidos(this.state.config.cursosExcluidos);
          }
        }
        var c = this.state.cursos.find(function(x) {
          return x.nome === nome;
        });
        if (!c) {
          c = {
            id: uid("curso"),
            nome,
            descricao: "",
            fonte: origem || "manual",
            notaOrigem: null,
            categoria: null,
            visivel: true,
            banner: null,
            bannerUrl: "",
            criadoEm: this._today()
          };
          this.state.cursos.push(c);
        }
        return c;
      };
      LabData.prototype.ensureModulo = function(cursoId, nome, origem, ordem) {
        nome = normName(nome) || "M\xF3dulo sem nome";
        var m = this.state.modulos.find(function(x) {
          return x.cursoId === cursoId && x.nome === nome;
        });
        if (!m) {
          m = {
            id: uid("mod"),
            cursoId,
            nome,
            ordem: typeof ordem === "number" ? ordem : this.state.modulos.length,
            notaOrigem: null
          };
          this.state.modulos.push(m);
        }
        if (origem && m.fonte !== "vault") m.fonte = "vault";
        return m;
      };
      LabData.prototype.ensureAula = function(moduloId, nome, origem, path) {
        nome = normName(nome) || "Aula sem nome";
        var a = this.state.aulas.find(function(x) {
          return x.moduloId === moduloId && x.nome === nome;
        });
        if (!a) {
          a = {
            id: path ? "note_" + String(path).replace(/[^A-Za-z0-9]/g, "_") : uid("aula"),
            moduloId,
            nome,
            ordem: this.state.aulas.filter(function(x) {
              return x.moduloId === moduloId;
            }).length,
            linkVideo: "",
            vista: false,
            nota: null,
            dataUltima: null,
            dataConclusao: null,
            tempoAssistido: 0,
            pdfs: [],
            materiaisOcultos: { nota: false, video: false, pdfs: [] },
            tituloNota: "",
            tituloVideo: "",
            pdfTitulos: [],
            fonte: origem || "manual",
            notaOrigem: path || null
          };
          this.state.aulas.push(a);
        }
        return a;
      };
      LabData.prototype._today = function() {
        return typeof this.host.dateString === "function" ? this.host.dateString() : dateString();
      };
      LabData.prototype._pathIn = function(path, pastas) {
        var p = String(path || "").replace(/\\/g, "/");
        if (/\/Templates?\//i.test(p)) return false;
        return (pastas || []).some(function(x) {
          return p.toLowerCase().indexOf(String(x).replace(/\\/g, "/").replace(/\/+$/, "").toLowerCase()) === 0;
        });
      };
      LabData.prototype.isNotePath = function(path) {
        return this._pathIn(path, this.state.config.pastas);
      };
      LabData.prototype.isCursoPath = function(path) {
        return this._pathIn(path, this.state.config.pastasCursos);
      };
      LabData.prototype.scanVault = function(notes) {
        var self = this;
        var list = Array.isArray(notes) ? notes : [];
        var aplicadas = 0;
        var vistasPorNota = {};
        var categoriaPorCurso = {};
        list.forEach(function(note) {
          var path = note && (note.path || note.file);
          if (!self.isCursoPath(path)) return;
          var fm = note.frontmatter || {};
          var cat = normCategoria(fm["Categoria de Estudos"] || fm["categoria de estudos"] || fm["Categoria de estudos"]);
          if (cat) {
            categoriaPorCurso[noteTitle(path)] = { valor: cat, mtime: note.mtime || 0 };
          }
          var banner = String(fm["banner"] || fm["Banner"] || "").trim();
          var tituloCurso = noteTitle(path);
          var cursoDaNota = self.ensureCurso(tituloCurso, "vault");
          if (cursoDaNota) {
            cursoDaNota.notaOrigem = path;
            cursoDaNota.fonte = "vault";
            if (cat) cursoDaNota.categoria = cat;
            if (banner) {
              cursoDaNota.banner = banner;
              if (typeof self.host.resolveBanner === "function") {
                cursoDaNota.bannerUrl = self.host.resolveBanner(banner) || "";
              }
            }
          }
          self.cursosPorTitulo = self.cursosPorTitulo || {};
          self.cursosPorTitulo[tituloCurso] = {
            banner: banner || null,
            notaOrigem: path
          };
        });
        list.forEach(function(note) {
          var path = note && (note.path || note.file);
          if (!self.isNotePath(path)) return;
          var fm = note.frontmatter || {};
          var tags = asList(fm.tags || fm.tag);
          var titulo = noteTitle(path);
          var temCurso = asList(fm["Cursos"] || fm["cursos"]).length > 0;
          var temModulo = !!normName(fm["M\xF3dulo"] || fm["modulo"]);
          var ehTarefaCurso = fm["tipo"] === "tarefa de curso" || tags.indexOf("notacursosestudos") > -1;
          if (!ehTarefaCurso && !temCurso && !temModulo) return;
          var nomeCurso = asList(fm["Cursos"] || fm["cursos"])[0];
          if (!nomeCurso) nomeCurso = "Cursos sem nome";
          var curso = self.ensureCurso(nomeCurso, "vault");
          if (!curso) return;
          var atual = categoriaPorCurso[nomeCurso] || { valor: "", mtime: 0 };
          var catAula = normCategoria(fm["Categoria de Estudos"] || fm["categoria de estudos"] || fm["Categoria de estudos"]);
          if (catAula && (note.mtime || 0) >= atual.mtime) {
            atual = { valor: catAula, mtime: note.mtime || 0 };
            categoriaPorCurso[nomeCurso] = atual;
          }
          var categoria = atual.valor || normName(fm["mat\xE9ria do concurso"] || fm["mat\xE9ria do concurso".toLowerCase()]);
          if (categoria) curso.categoria = categoria;
          var infoCurso = self.cursosPorTitulo && self.cursosPorTitulo[nomeCurso];
          if (infoCurso) {
            if (infoCurso.notaOrigem) curso.notaOrigem = infoCurso.notaOrigem;
            if (infoCurso.banner) curso.banner = infoCurso.banner;
          }
          if (curso.banner && typeof self.host.resolveBanner === "function") {
            curso.bannerUrl = self.host.resolveBanner(curso.banner) || "";
          }
          var modulo = self.ensureModulo(
            curso.id,
            normName(fm["M\xF3dulo"] || fm["modulo"]) || "M\xF3dulo sem nome",
            "vault"
          );
          var aula = self.state.aulas.find(function(a) {
            return a.notaOrigem === path;
          });
          if (!aula) {
            aula = self.state.aulas.find(function(a) {
              return a.moduloId === modulo.id && a.nome === titulo;
            });
          }
          if (aula) {
            aula.moduloId = modulo.id;
            aula.nome = titulo;
          } else {
            aula = self.ensureAula(modulo.id, titulo, "vault", path);
          }
          vistasPorNota[path] = true;
          var link = normName(fm["Link da Aula"] || fm["link da aula"]);
          if (link) {
            aula.linkVideo = /^https?:\/\//i.test(link) ? link : "";
            if (!aula.tituloVideo) aula.tituloVideo = titulo;
          }
          aula.vista = fm["Feito"] === true || fm["feito"] === true;
          aula.pdfs = asList(fm["pdfs"]);
          self.dedupePdfs(aula);
          aula.notaOrigem = path;
          aula.fonte = "vault";
          aula.sincronizadoEm = self._today();
          aplicadas++;
        });
        var antigas = this.state.aulas.filter(function(a) {
          return a.fonte === "vault" && a.notaOrigem && !vistasPorNota[a.notaOrigem];
        });
        if (antigas.length) {
          this.state.aulas = this.state.aulas.filter(function(a) {
            return antigas.indexOf(a) === -1;
          });
        }
        var vazios = this.state.modulos.filter(function(m) {
          return m.fonte === "vault" && !self.state.aulas.some(function(a) {
            return a.moduloId === m.id;
          });
        });
        if (vazios.length) {
          this.state.modulos = this.state.modulos.filter(function(m) {
            return vazios.indexOf(m) === -1;
          });
        }
        this.state.config.ultimaSync = this._today();
        return { notas: list.length, aplicadas };
      };
      LabData.prototype.addCurso = function(nome, descricao) {
        var c = this.ensureCurso(nome, "manual");
        if (c && descricao) c.descricao = String(descricao);
        this.save();
        return c;
      };
      LabData.prototype.addModulo = function(cursoId, nome) {
        if (!this.findCurso(cursoId)) return null;
        var m = this.ensureModulo(cursoId, nome, "manual");
        this.save();
        return m;
      };
      LabData.prototype.addAula = function(moduloId, nome, link) {
        if (!this.findModulo(moduloId)) return null;
        var a = this.ensureAula(moduloId, nome, "manual");
        if (link) a.linkVideo = String(link).trim();
        this.save();
        return a;
      };
      LabData.prototype.remover = function(tipo, id) {
        var k = tipo === "curso" ? "cursos" : tipo === "modulo" ? "modulos" : tipo === "aula" ? "aulas" : null;
        if (!k) return false;
        var antes = this.state[k].length;
        var excluido = tipo === "curso" ? this.state.cursos.find(function(c) {
          return c.id === id;
        }) : null;
        this.state[k] = this.state[k].filter(function(x) {
          return x.id !== id;
        });
        if (tipo === "curso") {
          if (excluido && excluido.nome) {
            this.state.config.cursosExcluidos = this.state.config.cursosExcluidos || [];
            if (this.state.config.cursosExcluidos.indexOf(excluido.nome) === -1) {
              this.state.config.cursosExcluidos.push(excluido.nome);
              if (typeof this.host.persistirExcluidos === "function") {
                this.host.persistirExcluidos(this.state.config.cursosExcluidos);
              }
            }
          }
          var mods = this.state.modulos.filter(function(m) {
            return m.cursoId === id;
          }).map(function(m) {
            return m.id;
          });
          this.state.modulos = this.state.modulos.filter(function(m) {
            return m.cursoId !== id;
          });
          this.state.aulas = this.state.aulas.filter(function(a) {
            return mods.indexOf(a.moduloId) === -1;
          });
        }
        if (tipo === "modulo") {
          this.state.aulas = this.state.aulas.filter(function(a) {
            return a.moduloId !== id;
          });
        }
        this.save();
        return this.state[k].length < antes;
      };
      LabData.prototype.setVista = function(aulaId, vista) {
        var a = this.findAula(aulaId);
        if (!a) return null;
        a.vista = !!vista;
        if (a.vista) a.dataConclusao = this._today();
        a.dataUltima = this._today();
        this.save();
        return a;
      };
      LabData.prototype.setNota = function(aulaId, nota) {
        var a = this.findAula(aulaId);
        if (!a) return null;
        var n = Number(nota);
        a.nota = isFinite(n) && n >= 0 && n <= 10 ? Math.round(n * 10) / 10 : null;
        a.dataUltima = this._today();
        this.save();
        return a;
      };
      LabData.prototype.registrarTempo = function(aulaId, segundos, data) {
        var a = this.findAula(aulaId);
        if (!a) return null;
        var s = Math.max(0, Math.round(Number(segundos) || 0));
        this.state.sessoes.push({
          id: uid("sess"),
          aulaId,
          duracaoSegundos: s,
          data: data || this._today(),
          horaInicio: (/* @__PURE__ */ new Date()).toISOString()
        });
        a.tempoAssistido = (a.tempoAssistido || 0) + s;
        a.dataUltima = data || this._today();
        this.save();
        return a;
      };
      LabData.prototype.aulasDoCurso = function(cursoId) {
        var mods = this.state.modulos.filter(function(m) {
          return m.cursoId === cursoId;
        }).map(function(m) {
          return m.id;
        });
        return this.state.aulas.filter(function(a) {
          return mods.indexOf(a.moduloId) > -1;
        });
      };
      LabData.prototype.progresso = function(cursoId) {
        var aulas = this.aulasDoCurso(cursoId);
        var vistas = aulas.filter(function(a) {
          return a.vista;
        }).length;
        return {
          total: aulas.length,
          vistas,
          pct: aulas.length ? Math.round(vistas * 100 / aulas.length) : 0
        };
      };
      LabData.prototype.tempoTotal = function() {
        return this.state.aulas.reduce(function(t, a) {
          return t + (a.tempoAssistido || 0);
        }, 0);
      };
      LabData.prototype.setTema = function(id) {
        this.state.config.tema = String(id || "bobina");
        this.save();
        return this.state.config.tema;
      };
      LabData.prototype.getTema = function() {
        return this.state.config.tema || "bobina";
      };
      LabData.prototype.materiaisOcultos = function(a) {
        if (!a.materiaisOcultos || typeof a.materiaisOcultos !== "object") {
          a.materiaisOcultos = { nota: false, video: false, pdfs: [] };
        }
        if (!Array.isArray(a.materiaisOcultos.pdfs)) a.materiaisOcultos.pdfs = [];
        return a.materiaisOcultos;
      };
      LabData.prototype.esconderMaterial = function(aulaId, tipo, valor) {
        var a = this.findAula(aulaId);
        if (!a) return null;
        var ocultos = this.materiaisOcultos(a);
        if (tipo === "nota") ocultos.nota = true;
        else if (tipo === "video") ocultos.video = true;
        else if (tipo === "pdf") {
          if (ocultos.pdfs.indexOf(valor) === -1) ocultos.pdfs.push(valor);
        } else return null;
        this.save();
        return a;
      };
      LabData.prototype.tituloMaterial = function(a, tipo, valor, indice) {
        if (!a) return "";
        if (tipo === "nota") return a.tituloNota || "Abrir nota";
        if (tipo === "video") return a.tituloVideo || a.nome || "Abrir v\xEDdeo";
        if (tipo === "pdf") {
          return a.pdfTitulos && a.pdfTitulos[indice] || "Abrir PDF" + (a.pdfs && a.pdfs.length > 1 ? " " + (Number(indice) + 1) : "");
        }
        return "";
      };
      LabData.prototype.atualizarMaterial = function(aulaId, tipo, valorAntigo, campos) {
        var a = this.findAula(aulaId);
        if (!a) return null;
        campos = campos || {};
        var ocultos = this.materiaisOcultos(a);
        if (tipo === "nota") {
          if (campos.notaOrigem) a.notaOrigem = String(campos.notaOrigem).trim();
          if (campos.titulo != null) a.tituloNota = String(campos.titulo).trim();
          ocultos.nota = false;
        } else if (tipo === "video") {
          if (campos.linkVideo) a.linkVideo = String(campos.linkVideo).trim();
          if (campos.titulo != null) a.tituloVideo = String(campos.titulo).trim();
          ocultos.video = false;
        } else if (tipo === "pdf") {
          var i = a.pdfs ? a.pdfs.indexOf(valorAntigo) : -1;
          if (i < 0) return null;
          var novo = campos.pdf ? String(campos.pdf).trim() : valorAntigo;
          a.pdfs[i] = novo;
          if (!Array.isArray(a.pdfTitulos)) a.pdfTitulos = [];
          while (a.pdfTitulos.length < a.pdfs.length) a.pdfTitulos.push("");
          if (campos.titulo != null) a.pdfTitulos[i] = String(campos.titulo).trim();
          ocultos.pdfs = ocultos.pdfs.filter(function(x) {
            return x !== valorAntigo && x !== novo;
          });
          this.dedupePdfs(a);
        } else return null;
        a.dataUltima = this._today();
        this.save();
        return a;
      };
      LabData.prototype.removerMaterial = function(aulaId, tipo, valor) {
        var a = this.findAula(aulaId);
        if (!a) return null;
        var ocultos = this.materiaisOcultos(a);
        if (tipo === "pdf") {
          var i = a.pdfs ? a.pdfs.indexOf(valor) : -1;
          if (i < 0) return null;
          a.pdfs.splice(i, 1);
          if (Array.isArray(a.pdfTitulos)) a.pdfTitulos.splice(i, 1);
          ocultos.pdfs = ocultos.pdfs.filter(function(x) {
            return x !== valor;
          });
        } else if (tipo === "video") {
          a.linkVideo = "";
          a.tituloVideo = "";
          ocultos.video = false;
        } else return null;
        this.save();
        return a;
      };
      LabData.prototype.materialVisivel = function(a, tipo, valor) {
        var ocultos = this.materiaisOcultos(a);
        if (tipo === "nota") return !ocultos.nota;
        if (tipo === "video") return !ocultos.video;
        if (tipo === "pdf") return ocultos.pdfs.indexOf(valor) === -1;
        return true;
      };
      LabData.prototype.setBanner = function(cursoId, valor) {
        var c = this.findCurso(cursoId);
        if (!c) return null;
        var bruto = String(valor || "").trim();
        if (bruto && !/^https?:\/\//i.test(bruto) && !/^\[\[.*\]\]$/.test(bruto)) {
          bruto = "[[" + bruto.replace(/\.md$/i, "") + "]]";
        }
        c.banner = bruto || null;
        c.bannerUrl = c.banner && typeof this.host.resolveBanner === "function" ? this.host.resolveBanner(c.banner) || "" : "";
        this.save();
        return c;
      };
      LabData.prototype.vincularNota = function(aulaId, path) {
        var a = this.findAula(aulaId);
        if (!a) return null;
        a.notaOrigem = path;
        a.notaCriada = true;
        a.fonte = "vault";
        a.dataUltima = this._today();
        this.save();
        return a;
      };
      LabData.prototype.setVisivel = function(cursoId, visivel) {
        var c = this.findCurso(cursoId);
        if (!c) return null;
        c.visivel = !!visivel;
        this.save();
        return c;
      };
      LabData.prototype.dedupePdfs = function(a) {
        if (!a) return;
        if (!Array.isArray(a.pdfs)) a.pdfs = [];
        if (!Array.isArray(a.pdfTitulos)) a.pdfTitulos = [];
        const vistos = {};
        const p = [], t = [];
        for (let i = 0; i < a.pdfs.length; i++) {
          const valor = a.pdfs[i];
          if (valor && vistos[valor]) continue;
          if (valor) vistos[valor] = true;
          p.push(valor);
          t.push(a.pdfTitulos[i] || "");
        }
        a.pdfs = p;
        a.pdfTitulos = t;
        const ocultos = this.materiaisOcultos(a);
        ocultos.pdfs = ocultos.pdfs.filter(function(x) {
          return vistos[x];
        });
      };
      LabData.prototype.addMaterial = function(aulaId, campos) {
        var a = this.findAula(aulaId);
        if (!a) return null;
        campos = campos || {};
        var ocultos = this.materiaisOcultos(a);
        if (campos.linkVideo) {
          a.linkVideo = String(campos.linkVideo).trim();
          a.tituloVideo = String(campos.tituloVideo || campos.titulo || a.nome || "").trim();
          ocultos.video = false;
        }
        if (campos.pdf) {
          if (!Array.isArray(a.pdfs)) a.pdfs = [];
          if (!Array.isArray(a.pdfTitulos)) a.pdfTitulos = [];
          while (a.pdfTitulos.length < a.pdfs.length) a.pdfTitulos.push("");
          var valorPdf = String(campos.pdf).trim();
          var indicePdf = a.pdfs.indexOf(valorPdf);
          if (indicePdf > -1) {
            if (campos.tituloPdf || campos.titulo) {
              while (a.pdfTitulos.length < a.pdfs.length) a.pdfTitulos.push("");
              a.pdfTitulos[indicePdf] = String(campos.tituloPdf || campos.titulo).trim();
            }
          } else {
            a.pdfs.push(valorPdf);
            a.pdfTitulos.push(String(campos.tituloPdf || campos.titulo || "").trim());
          }
          ocultos.pdfs = ocultos.pdfs.filter(function(x) {
            return x !== valorPdf;
          });
        }
        if (campos.notaOrigem) {
          a.notaOrigem = String(campos.notaOrigem).trim();
          a.tituloNota = String(campos.tituloNota || campos.titulo || "").trim();
          a.fonte = "vault";
          ocultos.nota = false;
        }
        a.dataUltima = this._today();
        this.save();
        return a;
      };
      LabData.prototype.categorias = function() {
        var grupos = [];
        var porNome = {};
        this.state.cursos.forEach(function(c) {
          if (c.visivel === false) return;
          var nome = c.categoria || "Sem categoria";
          if (!porNome[nome]) {
            porNome[nome] = { nome, cursos: [] };
            grupos.push(porNome[nome]);
          }
          porNome[nome].cursos.push(c);
        });
        return grupos.sort(function(a, b) {
          return a.nome.localeCompare(b.nome, "pt-BR");
        });
      };
      LabData.prototype.streak = function() {
        var dias = {};
        this.state.sessoes.forEach(function(s) {
          if (s.data) dias[s.data] = true;
        });
        var hoje = this._today();
        var cursor = dias[hoje] ? hoje : addDays(hoje, -1);
        var n = 0;
        while (dias[cursor]) {
          n++;
          cursor = addDays(cursor, -1);
        }
        return n;
      };
      LabData.prototype.addFlashcard = function(aulaId, frente, verso, opts) {
        opts = opts || {};
        var c = {
          id: uid("card"),
          aulaId: aulaId || null,
          tipo: opts.tipo || "Normal",
          tags: Array.isArray(opts.tags) ? opts.tags : [],
          frente: String(frente || "").trim(),
          verso: String(verso || "").trim(),
          nivel: 0,
          ultimaRevisao: null,
          proximaRevisao: this._today()
        };
        this.state.flashcards.push(c);
        this.save();
        return c;
      };
      LabData.prototype.atualizarFlashcard = function(id, dados) {
        var c = this.state.flashcards.find(function(x) {
          return x.id === id;
        });
        if (!c || !dados) return null;
        if (dados.tipo) c.tipo = dados.tipo;
        if (dados.tags) c.tags = dados.tags;
        if (dados.frente != null) c.frente = String(dados.frente).trim();
        if (dados.verso != null) c.verso = String(dados.verso).trim();
        this.save();
        return c;
      };
      LabData.prototype.flashcardsDaAula = function(aulaId) {
        return this.state.flashcards.filter(function(c) {
          return c.aulaId === aulaId;
        });
      };
      LabData.prototype.removerFlashcard = function(id) {
        var antes = this.state.flashcards.length;
        this.state.flashcards = this.state.flashcards.filter(function(c) {
          return c.id !== id;
        });
        this.save();
        return this.state.flashcards.length < antes;
      };
      LabData.prototype.revisarFlashcard = function(id, acerto) {
        var c = this.state.flashcards.find(function(x) {
          return x.id === id;
        });
        if (!c) return null;
        c.nivel = acerto ? (c.nivel || 0) + 1 : 0;
        c.ultimaRevisao = this._today();
        c.proximaRevisao = addDays(c.ultimaRevisao, Math.max(1, Math.pow(2, c.nivel)));
        this.save();
        return c;
      };
      var api = {
        KEY,
        uid,
        dateString,
        addDays,
        normName,
        normCategoria,
        noteTitle,
        asList,
        normalizeState,
        LabData
      };
      global.LabTeslaCore = api;
      if (typeof module2 !== "undefined" && module2.exports) module2.exports = api;
    })(typeof window !== "undefined" ? window : globalThis);
  }
});

// src/ui.js
var require_ui = __commonJS({
  "src/ui.js"(exports2, module2) {
    (function(global) {
      "use strict";
      function esc(v) {
        return String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
      }
      function htmlSeguro(v) {
        var s = String(v == null ? "" : v);
        s = s.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
        s = s.replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "");
        s = s.replace(/javascript:/gi, "");
        return s;
      }
      function fmtTempo(seg) {
        seg = Math.max(0, Math.round(seg || 0));
        var h = Math.floor(seg / 3600);
        var m = Math.floor(seg % 3600 / 60);
        return h ? h + "h " + m + "min" : m + "min";
      }
      function render(root, data, handlers, route) {
        if (!root) return null;
        var h = handlers || {};
        route = route || { pagina: "inicio" };
        var estado = data.state;
        if (route.pagina === "curso") return renderCurso(root, data, h, route);
        if (route.pagina === "aula") return renderAula(root, data, h, route);
        return renderInicio(root, data, h);
      }
      function topbar(titulo, sub, botoes) {
        var out = ['<div class="lt-top"><div class="lt-top-title">'];
        out.push('<button class="lt-btn" data-act="voltar" title="Voltar">\u2190</button>');
        out.push("<div><h1>" + esc(titulo) + "</h1>");
        if (sub) out.push('<div class="lt-sub">' + esc(sub) + "</div>");
        out.push('</div></div><div class="lt-top-btns">');
        (botoes || []).forEach(function(b) {
          out.push('<button class="lt-btn' + (b.classe ? " " + b.classe : "") + '" data-act="' + b.act + '"' + (b.id ? ' data-id="' + esc(b.id) + '"' : "") + ">" + esc(b.label) + "</button>");
        });
        out.push("</div></div>");
        return out.join("");
      }
      function renderInicio(root, data, h) {
        var estado = data.state;
        var totalGeral = 0, vistasGeral = 0;
        estado.cursos.forEach(function(c) {
          var p = data.progresso(c.id);
          totalGeral += p.total;
          vistasGeral += p.vistas;
        });
        var pctGeral = totalGeral ? Math.round(vistasGeral * 100 / totalGeral) : 0;
        var out = ['<div class="lt-wrap" data-lt-theme="' + esc(data.getTema()) + '">'];
        out.push('<div class="lt-top"><div><h1>Laborat\xF3rio de Tesla</h1><div class="lt-sub">Seus cursos, m\xF3dulos e aulas em v\xEDdeo</div></div><div class="lt-top-btns"><button class="lt-btn" data-act="tema">\u{1F3A8} Tema</button><button class="lt-btn" data-act="sync">\u21BB Sincronizar notas</button><button class="lt-btn" data-act="gerenciar">\u{1F441} Escolher cursos' + (estado.cursos.filter(function(c) {
          return c.visivel === false;
        }).length ? " (" + estado.cursos.filter(function(c) {
          return c.visivel === false;
        }).length + " oculto)" : "") + '</button><button class="lt-btn primary" data-act="add-curso">\uFF0B Novo curso</button></div></div>');
        out.push('<div class="lt-stats"><div class="lt-stat"><span class="lt-stat-n">' + pctGeral + '%</span><span>Progresso</span></div><div class="lt-stat"><span class="lt-stat-n">' + vistasGeral + "/" + totalGeral + '</span><span>Aulas vistas</span></div><div class="lt-stat"><span class="lt-stat-n">' + fmtTempo(data.tempoTotal()) + '</span><span>Tempo assistido</span></div><div class="lt-stat"><span class="lt-stat-n">' + data.streak() + "</span><span>Sequ\xEAncia (dias)</span></div></div>");
        var grupos = data.categorias();
        if (!grupos.length) {
          out.push('<div class="lt-empty">Nenhum curso ainda. Clique em <b>Novo curso</b> ou sincronize as notas do cofre.</div>');
        }
        grupos.forEach(function(g) {
          out.push('<section class="lt-categoria"><div class="section-header"><div class="section-left"><div class="section-title-group"><div class="section-kicker">CURSOS EM FOCO \u{1F3AF}</div><div class="section-title">' + esc(g.nome) + '</div><div class="section-desc">Cursos desta categoria</div></div><div class="section-count">' + g.cursos.length + " curso(s)</div></div></div>");
          out.push('<div class="cards-grid">');
          g.cursos.forEach(function(c) {
            var p = data.progresso(c.id);
            var mods = data.state.modulos.filter(function(m) {
              return m.cursoId === c.id;
            }).length;
            out.push('<div class="concurso-card lt-card-curso" data-act="abrir-curso" data-id="' + esc(c.id) + '"><div class="card-top-stripe"></div>' + (c.bannerUrl ? '<div class="card-banner"><img src="' + esc(c.bannerUrl) + '" alt="Capa de ' + esc(c.nome) + '"></div>' : "") + '<div class="card-body"><div class="card-inst"><div class="card-inst-info"><div class="card-nome">' + esc(c.nome) + '</div><div class="card-banca">' + esc(c.categoria || "Curso do cofre") + '</div><div class="card-cargo">' + mods + " m\xF3dulo(s) \xB7 " + p.total + ' aula(s)</div></div></div><div class="card-stats"><div class="card-stat"><div class="card-stat-val">' + p.total + '</div><div class="card-stat-label">Aulas</div></div><div class="card-stat"><div class="card-stat-val">' + p.vistas + '</div><div class="card-stat-label">Vistas</div></div><div class="card-stat"><div class="card-stat-val">' + p.pct + '%</div><div class="card-stat-label">Progresso</div></div></div><div class="card-prog-head"><div class="card-prog-main"><span>Progresso</span><span class="card-prog-total">' + p.vistas + " / " + p.total + " (" + p.pct + '%)</span></div></div><div class="card-prog-bar"><div class="card-prog-fill" style="width:' + p.pct + '%"></div></div></div><div class="card-footer"><div class="card-last-study">' + (c.fonte === "vault" ? "Sincronizado do cofre" : "Cadastro manual") + '</div><div class="lt-card-actions"><button class="lt-mini" data-act="set-banner" data-id="' + esc(c.id) + '">\u{1F5BC} Capa</button><button class="lt-mini danger" data-act="excluir-curso" data-id="' + esc(c.id) + '">\u{1F5D1} Excluir</button><div class="card-enter">Abrir \u2192</div></div></div></div>');
          });
          out.push("</div></section>");
        });
        out.push("</div>");
        bind(root, h, "inicio");
        root.innerHTML = out.join("");
        return root;
      }
      function renderCurso(root, data, h, route) {
        var c = data.findCurso(route.cursoId);
        if (!c) return renderInicio(root, data, h);
        var p = data.progresso(c.id);
        var out = ['<div class="lt-wrap" data-lt-theme="' + esc(data.getTema()) + '">'];
        out.push(topbar(c.nome, (c.categoria || "Sem categoria") + " \xB7 " + p.pct + "% conclu\xEDdo", [
          { act: "sync", label: "\u21BB Sincronizar" },
          { act: "add-mod", id: c.id, label: "\uFF0B M\xF3dulo", classe: "primary" }
        ]));
        out.push('<div class="lt-bar lt-bar-global"><div style="width:' + p.pct + '%"></div></div>');
        var mods = data.state.modulos.filter(function(m) {
          return m.cursoId === c.id;
        });
        if (!mods.length) out.push('<div class="lt-empty">Sem m\xF3dulos. Use \uFF0B M\xF3dulo.</div>');
        mods.forEach(function(m, i) {
          var aulas = data.state.aulas.filter(function(a) {
            return a.moduloId === m.id;
          });
          var vistas = aulas.filter(function(a) {
            return a.vista;
          }).length;
          out.push('<section class="lt-modulo table-card' + (route.focoModulo === m.id ? " foco" : "") + '" data-modulo="' + esc(m.id) + '">');
          out.push('<div class="card-header"><div><div class="card-title">' + esc(m.nome) + '</div><div class="card-sub">' + aulas.length + " aula(s) \xB7 " + vistas + ' vista(s)</div></div><button class="lt-mini" data-act="add-aula" data-id="' + esc(m.id) + '">\uFF0B Aula</button></div>');
          out.push('<div class="lt-lista">');
          aulas.forEach(function(a, j) {
            out.push('<div class="lt-linha" data-act="abrir-aula" data-id="' + esc(a.id) + '"><span class="lt-num">' + String(j + 1).padStart(2, "0") + '</span><span class="lt-linha-nome' + (a.vista ? " vista" : "") + '">' + esc(a.nome) + '</span><span class="lt-linha-acoes">' + (a.vista ? '<span class="lt-tag ok">\u2713 vista</span>' : '<span class="lt-tag">n\xE3o vista</span>') + (a.linkVideo ? '<span class="lt-tag">\u25B6 v\xEDdeo</span>' : "") + (a.pdfs && a.pdfs.length ? '<span class="lt-tag">PDF</span>' : "") + (a.notaOrigem ? '<span class="lt-tag">nota</span>' : "") + "</span></div>");
          });
          if (!aulas.length) out.push('<div class="lt-empty-small">Sem aulas neste m\xF3dulo.</div>');
          out.push("</div></section>");
        });
        out.push("</div>");
        bind(root, h, "curso");
        root.innerHTML = out.join("");
        return root;
      }
      function renderAula(root, data, h, route) {
        var a = data.findAula(route.aulaId);
        if (!a) return renderInicio(root, data, h);
        var modulo = data.findModulo(a.moduloId);
        var curso = modulo ? data.findCurso(modulo.cursoId) : null;
        var out = ['<div class="lt-wrap" data-lt-theme="' + esc(data.getTema()) + '">'];
        out.push(topbar(a.nome, (curso ? curso.nome + " \xB7 " : "") + (modulo ? modulo.nome : ""), []));
        out.push('<section class="lt-materiais table-card"><div class="card-header"><div class="card-title">\u{1F4DA} Materiais da aula</div><button class="lt-mini" data-act="add-material" data-id="' + esc(a.id) + '">\uFF0B Material / link</button></div><div class="lt-material-list">');
        var tem = false;
        function linhaMaterial(abrirAct, abrirId, icone, titulo, tipo, valor, extra) {
          return '<div class="lt-material-row"><button class="materials-access-btn" data-act="' + abrirAct + '" data-id="' + esc(abrirId) + '" title="' + esc(titulo) + '"' + (extra || "") + '><span class="materials-access-logo">' + icone + '</span><span class="materials-access-title">' + esc(titulo) + '</span><span class="materials-access-count">' + esc(tipo) + '</span></button><button class="lt-mini" data-act="editar-material" data-id="' + esc(a.id) + '" data-tipo="' + tipo + '" data-valor="' + esc(valor) + '" title="Editar t\xEDtulo e link">\u270E</button><button class="lt-mini danger" data-act="excluir-material" data-id="' + esc(a.id) + '" data-tipo="' + tipo + '" data-valor="' + esc(valor) + '" title="Remover da interface">\u2715</button></div>';
        }
        if (a.notaOrigem && data.materialVisivel(a, "nota", a.notaOrigem)) {
          tem = true;
          out.push(linhaMaterial(
            "abrir-nota",
            a.notaOrigem,
            "\u{1F4DD}",
            data.tituloMaterial(a, "nota", a.notaOrigem),
            "NOTA",
            a.notaOrigem
          ));
        }
        if (a.linkVideo && data.materialVisivel(a, "video", a.linkVideo)) {
          tem = true;
          out.push(linhaMaterial(
            "abrir-video",
            a.id,
            "\u25B6\uFE0F",
            data.tituloMaterial(a, "video", a.linkVideo),
            "V\xCDDEO",
            a.linkVideo
          ));
        }
        (a.pdfs || []).forEach(function(pdf, i) {
          if (!data.materialVisivel(a, "pdf", pdf)) return;
          tem = true;
          out.push(linhaMaterial(
            "abrir-pdf",
            a.id,
            "\u{1F4D5}",
            data.tituloMaterial(a, "pdf", pdf, i),
            "PDF",
            pdf,
            ' data-indice="' + i + '"'
          ));
        });
        if (!tem) out.push('<div class="lt-empty-small">Esta aula ainda n\xE3o tem materiais. Sincronize as notas ou cadastre um link.</div>');
        out.push("</div></section>");
        out.push('<section class="lt-materiais table-card"><div class="card-header"><div class="card-title">\u2705 Seu acompanhamento</div></div><div class="lt-controle"><label class="lt-check"><input type="checkbox" data-act="vista" data-id="' + esc(a.id) + '"' + (a.vista ? " checked" : "") + '> Vista</label><label class="lt-campo">Nota (0\u201310) <input class="lt-nota" type="number" min="0" max="10" step="0.1" data-act="nota" data-id="' + esc(a.id) + '" value="' + (a.nota == null ? "" : esc(a.nota)) + '"></label><button class="lt-btn" data-act="tempo" data-id="' + esc(a.id) + '">\u23F1 ' + fmtTempo(a.tempoAssistido) + '</button><button class="lt-btn" data-act="card" data-id="' + esc(a.id) + '">\uFF0B Flashcard</button></div><div class="lt-aula-meta">' + (a.dataUltima ? "\xDAltima: " + esc(a.dataUltima) + " \xB7 " : "") + (a.dataConclusao ? "Conclu\xEDda: " + esc(a.dataConclusao) + " \xB7 " : "") + "Tempo assistido: " + fmtTempo(a.tempoAssistido) + "</div></section>");
        var cards = data.flashcardsDaAula(a.id);
        out.push('<section class="lt-materiais table-card"><div class="card-header"><div class="card-title">\u{1F3B4} Flashcards (' + cards.length + ')</div><button class="lt-mini" data-act="card" data-id="' + esc(a.id) + '">\uFF0B Novo</button></div>');
        if (!cards.length) {
          out.push('<div class="lt-empty-small">Nenhum flashcard nesta aula. Use \uFF0B Flashcard para criar um.</div>');
        }
        cards.forEach(function(c) {
          out.push('<div class="lt-card-item"><div class="lt-card-meta"><span class="lt-tag">' + esc(c.tipo || "Normal") + "</span>" + (c.tags && c.tags.length ? '<span class="lt-tag">' + esc(c.tags.join(", ")) + "</span>" : "") + '</div><div class="lt-card-frente">' + htmlSeguro(c.frente) + '</div><div class="lt-card-verso">' + htmlSeguro(c.verso) + '</div><div class="lt-card-actions"><button class="lt-mini" data-act="card-ok" data-id="' + esc(c.id) + '">\u2713 Acertei</button><button class="lt-mini" data-act="card-err" data-id="' + esc(c.id) + '">\u2717 Errei</button><button class="lt-mini" data-act="card-edit" data-id="' + esc(c.id) + '" title="Editar flashcard">\u270E</button><button class="lt-mini danger" data-act="card-del" data-id="' + esc(c.id) + '" title="Excluir flashcard">\u2715</button></div><div class="lt-tag">n\xEDvel ' + (c.nivel || 0) + " \xB7 pr\xF3xima " + esc(c.proximaRevisao || "\u2014") + "</div></div>");
        });
        out.push("</section>");
        out.push("</div>");
        bind(root, h, "aula");
        root.innerHTML = out.join("");
        return root;
      }
      function bind(root, h, pagina) {
        root.onclick = function(ev) {
          var el = ev.target.closest("[data-act]");
          if (!el) return;
          var act = el.getAttribute("data-act");
          var id = el.getAttribute("data-id");
          if (act === "voltar" && h.onVoltar) h.onVoltar();
          else if (act === "abrir-curso" && h.onAbrirCurso) h.onAbrirCurso(id);
          else if (act === "abrir-aula" && h.onAbrirAula) h.onAbrirAula(id);
          else if (act === "sync" && h.onSync) h.onSync();
          else if (act === "tema" && h.onTema) h.onTema();
          else if (act === "set-banner" && h.onSetBanner) h.onSetBanner(id);
          else if (act === "excluir-curso" && h.onExcluirCurso) h.onExcluirCurso(id);
          else if (act === "add-curso" && h.onAddCurso) h.onAddCurso();
          else if (act === "gerenciar" && h.onGerenciar) h.onGerenciar();
          else if (act === "add-mod" && h.onAddModulo) h.onAddModulo(id);
          else if (act === "add-aula" && h.onAddAula) h.onAddAula(id);
          else if (act === "add-material" && h.onAddMaterial) h.onAddMaterial(id);
          else if (act === "editar-material" && h.onEditarMaterial) {
            h.onEditarMaterial(
              id,
              el.getAttribute("data-tipo"),
              el.getAttribute("data-valor"),
              el.getAttribute("data-indice")
            );
          } else if (act === "excluir-material" && h.onExcluirMaterial) {
            h.onExcluirMaterial(
              id,
              el.getAttribute("data-tipo"),
              el.getAttribute("data-valor")
            );
          } else if (act === "abrir-nota" && h.onNotaVault) h.onNotaVault(id);
          else if (act === "abrir-video" && h.onVideo) {
            var d = h.getData && h.getData();
            var a = d && d.findAula(id);
            if (a && a.linkVideo) h.onVideo(a.linkVideo);
          } else if (act === "abrir-pdf" && h.onPdf) {
            var d2 = h.getData && h.getData();
            var a2 = d2 && d2.findAula(id);
            if (a2 && a2.pdfs) h.onPdf(a2.pdfs[Number(el.getAttribute("data-indice")) || 0]);
          } else if (act === "tempo" && h.onTempo) h.onTempo(id);
          else if (act === "card" && h.onAddCard) h.onAddCard(id);
          else if (act === "card-edit" && h.onEditarCard) h.onEditarCard(id);
          else if (act === "card-del" && h.onRemoverCard) h.onRemoverCard(id);
          else if (act === "card-ok" && h.onReview) h.onReview(id, true);
          else if (act === "card-err" && h.onReview) h.onReview(id, false);
        };
        root.onchange = function(ev) {
          var el = ev.target;
          if (el.getAttribute("data-act") === "vista" && h.onVista) {
            h.onVista(el.getAttribute("data-id"), el.checked);
          } else if (el.getAttribute("data-act") === "nota" && h.onNota) {
            h.onNota(el.getAttribute("data-id"), el.value);
          }
        };
      }
      var api = { esc, fmtTempo, render };
      global.LabTeslaUI = api;
      if (typeof module2 !== "undefined" && module2.exports) module2.exports = api;
    })(typeof window !== "undefined" ? window : globalThis);
  }
});

// src/themes.js
var require_themes = __commonJS({
  "src/themes.js"(exports2, module2) {
    (function(global) {
      "use strict";
      var TEMAS = [
        {
          id: "bobina",
          nome: "Bobina de Tesla",
          desc: "Grafite e violeta el\xE9trico \u2014 a identidade do laborat\xF3rio.",
          cores: {
            bg2: "#12141c",
            bg3: "#1b1f2c",
            border: "#252a3a",
            border2: "#343a52",
            text: "#eef0f8",
            text2: "#f4f5fb",
            text3: "#a9aec7",
            accent: "#8b6cff",
            accent2: "#4f9cff",
            green: "#3ecf8e",
            yellow: "#ffd166",
            orange: "#f5874a",
            red: "#f55a5a"
          }
        },
        {
          id: "caderno",
          nome: "Caderno de Laborat\xF3rio",
          desc: "Papel claro e tinta azul \u2014 leitura longa sem fadiga.",
          claro: true,
          cores: {
            bg2: "#f6f1e6",
            bg3: "#ede6d6",
            border: "#d6cdb8",
            border2: "#c3b89e",
            text: "#26324a",
            text2: "#1e2940",
            text3: "#6e6a5c",
            accent: "#2f5fa8",
            accent2: "#7a5cc6",
            green: "#2f8a63",
            yellow: "#b8862b",
            orange: "#b96a3a",
            red: "#b23939"
          }
        },
        {
          id: "painel",
          nome: "Painel de Instrumentos",
          desc: "Preto de instrumento, ciano e verde-lim\xE3o \u2014 t\xE9cnica e m\xE9tricas.",
          cores: {
            bg2: "#0b0f11",
            bg3: "#121a1d",
            border: "#223034",
            border2: "#2f4247",
            text: "#e6f5f2",
            text2: "#f0fffb",
            text3: "#8fb2ad",
            accent: "#37e0cf",
            accent2: "#b6e84a",
            green: "#6ee7a8",
            yellow: "#e5d35b",
            orange: "#ef9a4c",
            red: "#f26868"
          }
        },
        {
          id: "ambar",
          nome: "\xC2mbar Noturno",
          desc: "Marrom escuro e \xE2mbar \u2014 estudo \xE0 noite com menos luz azul.",
          cores: {
            bg2: "#1a1512",
            bg3: "#241d18",
            border: "#3a2e26",
            border2: "#4d3d32",
            text: "#f2e6d6",
            text2: "#fbf1e4",
            text3: "#b6a28e",
            accent: "#f0b45c",
            accent2: "#d9793d",
            green: "#8fc97a",
            yellow: "#ffd98a",
            orange: "#ff9d5c",
            red: "#e46a5a"
          }
        },
        {
          id: "minimal",
          nome: "Minimal Lab",
          desc: "Neutro e discreto \u2014 n\xE3o briga com o tema do cofre.",
          cores: {
            bg2: "#181a1f",
            bg3: "#202329",
            border: "#30343d",
            border2: "#3d424e",
            text: "#e8eaf0",
            text2: "#f2f3f7",
            text3: "#a3a7b4",
            accent: "#9aa4b8",
            accent2: "#c2c9d6",
            green: "#69b98d",
            yellow: "#d8c07a",
            orange: "#cf946b",
            red: "#d97a7a"
          }
        },
        {
          id: "osciloscopio",
          nome: "Oscilosc\xF3pio",
          desc: "F\xF3sforo verde sobre preto \u2014 laborat\xF3rio de instrumentos anal\xF3gicos.",
          cores: {
            bg2: "#070d0a",
            bg3: "#0e1813",
            border: "#1d3327",
            border2: "#2b4b39",
            text: "#d8ffe9",
            text2: "#ecfff4",
            text3: "#7fae94",
            accent: "#39ff9e",
            accent2: "#28d6c4",
            green: "#6dffa8",
            yellow: "#d8e85a",
            orange: "#ffab52",
            red: "#ff6b6b"
          }
        },
        {
          id: "artico",
          nome: "Laborat\xF3rio \xC1rtico",
          desc: "Branco cl\xEDnico e ciano \u2014 limpo, frio e muito leg\xEDvel.",
          claro: true,
          cores: {
            bg2: "#f2f7f9",
            bg3: "#e4eef2",
            border: "#c8d9e0",
            border2: "#adc5cf",
            text: "#16323d",
            text2: "#0d2530",
            text3: "#5f7b87",
            accent: "#0e7c86",
            accent2: "#3b8fb5",
            green: "#2a8a72",
            yellow: "#b9902f",
            orange: "#c27043",
            red: "#bb4b52"
          }
        },
        {
          id: "cobre",
          nome: "Cobre e Ard\xF3sia",
          desc: "Ard\xF3sia escura com cobre e dourado \u2014 a era das bobinas.",
          cores: {
            bg2: "#1b1e22",
            bg3: "#262a2f",
            border: "#393e45",
            border2: "#4b525b",
            text: "#f0e7dc",
            text2: "#fbf3e9",
            text3: "#ac9b8a",
            accent: "#d18b57",
            accent2: "#e0bd78",
            green: "#8fb98a",
            yellow: "#e8c877",
            orange: "#e3975f",
            red: "#d9736a"
          }
        },
        {
          id: "violeta",
          nome: "Violeta Profunda",
          desc: "\xCDndigo profundo com magenta \u2014 experiments noturnos.",
          cores: {
            bg2: "#140f24",
            bg3: "#1f1834",
            border: "#322752",
            border2: "#443668",
            text: "#eee6ff",
            text2: "#f7f1ff",
            text3: "#a99bc7",
            accent: "#c77dff",
            accent2: "#ff6b9a",
            green: "#67d9b0",
            yellow: "#f0cf73",
            orange: "#f59a6a",
            red: "#f2698f"
          }
        },
        {
          id: "campo",
          nome: "Caderno de Campo",
          desc: "Oliva e papel kaki \u2014 anota\xE7\xF5es de campo e observa\xE7\xF5es.",
          cores: {
            bg2: "#20241c",
            bg3: "#2b3026",
            border: "#3d4534",
            border2: "#505a44",
            text: "#e8e6d2",
            text2: "#f5f2df",
            text3: "#a7ab90",
            accent: "#b7c47e",
            accent2: "#d8c896",
            green: "#9bcf78",
            yellow: "#e0cf7a",
            orange: "#d9995c",
            red: "#d48070"
          }
        },
        {
          id: "acdc",
          nome: "Tesla AC/DC",
          desc: "Preto profundo, vermelho e dourado \u2014 corrente alternada.",
          cores: {
            bg2: "#100d0d",
            bg3: "#1b1513",
            border: "#332623",
            border2: "#4a3730",
            text: "#fbeee9",
            text2: "#fff6f2",
            text3: "#bfa9a1",
            accent: "#e5484d",
            accent2: "#f5c96b",
            green: "#6dc79a",
            yellow: "#ffd880",
            orange: "#f08a55",
            red: "#ff5f62"
          }
        },
        {
          id: "grafite-azul",
          nome: "Grafite Azul",
          desc: "Azul-marinho e a\xE7o \u2014 s\xF3brio, t\xE9cnico e escuro.",
          cores: {
            bg2: "#101a2b",
            bg3: "#18263c",
            border: "#273a56",
            border2: "#36506f",
            text: "#e6efff",
            text2: "#f4f8ff",
            text3: "#9bb4d4",
            accent: "#5aa9e6",
            accent2: "#a9c6e3",
            green: "#63c6a4",
            yellow: "#e2c877",
            orange: "#e09a67",
            red: "#e57474"
          }
        }
      ];
      function themeCss() {
        var partes = [];
        TEMAS.forEach(function(t) {
          var v = t.cores;
          partes.push('.lt-wrap[data-lt-theme="' + t.id + '"],body[data-lt-theme="' + t.id + '"]{');
          Object.keys(v).forEach(function(k) {
            partes.push("--lt-" + k + ":" + v[k] + ";");
          });
          partes.push("}");
        });
        return partes.join("\n");
      }
      var api = { TEMAS, themeCss };
      global.LabTeslaThemes = api;
      if (typeof module2 !== "undefined" && module2.exports) module2.exports = api;
    })(typeof window !== "undefined" ? window : globalThis);
  }
});

// src/style.js
var require_style = __commonJS({
  "src/style.js"(exports2, module2) {
    (function(global) {
      "use strict";
      var Themes2 = require_themes();
      var CSS2 = [
        ".lt-wrap{--bg2:var(--lt-bg2,var(--background-secondary,#13161e));",
        "--bg3:var(--lt-bg3,var(--background-tertiary,#1a1e2a));",
        "--border:var(--lt-border,var(--background-modifier-border,#252836));",
        "--border2:var(--lt-border2,var(--background-modifier-border-hover,#2e3347));",
        "--accent:var(--lt-accent,#8b6cff);--accent2:var(--lt-accent2,#4f9cff);",
        "--text:var(--lt-text,var(--text-normal,#eef0f8));--text2:var(--lt-text2,var(--text-normal,#f4f5fb));",
        "--text3:var(--lt-text3,var(--text-muted,#a9aec7));--green:var(--lt-green,#3ecf8e);",
        "--yellow:var(--lt-yellow,#ffd166);--orange:var(--lt-orange,#f5874a);--red:var(--lt-red,#f55a5a);",
        "background:var(--bg2);color:var(--text);font-family:var(--font-interface,Inter,sans-serif);",
        "padding:20px;overflow-y:auto;height:100%;box-sizing:border-box}",
        ".lt-wrap .lt-top{display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between;margin-bottom:16px}",
        ".lt-wrap .lt-top-title{display:flex;gap:10px;align-items:center;min-width:0}",
        ".lt-wrap h1{font-size:22px;margin:0;overflow-wrap:anywhere;color:var(--text)}",
        ".lt-sub{font-size:12px;color:var(--text3);margin-top:4px;overflow-wrap:anywhere}",
        ".lt-top-btns{display:flex;flex-wrap:wrap;gap:8px}",
        ".lt-btn,.lt-mini{font-family:inherit;cursor:pointer;border-radius:8px;border:1px solid var(--border2);",
        "background:var(--bg3);color:var(--text2);padding:8px 12px;font-size:12px}",
        ".lt-btn.primary{background:linear-gradient(135deg,var(--accent),var(--accent2));color:#fff;border:none;font-weight:700}",
        ".lt-mini{padding:5px 8px;font-size:11px}",
        ".lt-mini.danger{color:var(--red);border-color:var(--red)}",
        ".lt-mini.danger:hover{background:rgba(245,90,90,.12)}",
        ".lt-stats{display:flex;flex-wrap:wrap;gap:10px;margin-bottom:18px}",
        ".lt-stat{flex:1 1 130px;background:var(--bg3);border:1px solid var(--border);",
        "border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:4px;border-top:3px solid var(--accent)}",
        ".lt-stat-n{font-size:20px;font-weight:700;color:var(--accent)}",
        ".lt-stat span:last-child{font-size:11px;color:var(--text3)}",
        ".lt-empty,.lt-empty-small{color:var(--text3);font-size:12px;padding:18px;text-align:center;",
        "border:1px dashed var(--border);border-radius:10px}",
        ".lt-empty-small{padding:10px}",
        ".lt-categoria{margin-bottom:24px}",
        ".lt-wrap .section-header{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:12px}",
        ".lt-wrap .section-kicker{font-size:11px;font-weight:800;color:var(--accent);text-transform:uppercase;letter-spacing:1px}",
        ".lt-wrap .section-title{font-size:18px;font-weight:700;color:var(--text);margin-top:3px}",
        ".lt-wrap h2{color:var(--text)}",
        ".lt-wrap .section-desc{font-size:12px;color:var(--text3);margin-top:2px}",
        ".lt-wrap .section-count{font-size:11px;color:var(--text3);border:1px solid var(--border);",
        "border-radius:20px;padding:4px 12px;background:var(--bg3)}",
        ".lt-wrap .cards-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:20px}",
        ".lt-wrap .concurso-card{background:var(--bg2);border:1px solid var(--border);border-radius:16px;",
        "overflow:hidden;cursor:pointer;transition:all .2s;display:flex;flex-direction:column;height:100%}",
        ".lt-wrap .concurso-card:hover{border-color:var(--accent);transform:translateY(-3px);box-shadow:0 12px 40px rgba(0,0,0,.3)}",
        ".lt-wrap .card-top-stripe{height:3px;background:linear-gradient(135deg,var(--accent),var(--accent2))}",
        ".lt-wrap .card-banner{height:120px;overflow:hidden;background:var(--bg3);border-bottom:1px solid var(--border)}",
        ".lt-wrap .card-banner img{width:100%;height:100%;object-fit:cover;display:block}",
        ".lt-card-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}",
        ".lt-wrap .card-body{padding:20px;flex:1}",
        ".lt-wrap .card-nome{font-size:16px;font-weight:700;color:var(--text);overflow-wrap:anywhere}",
        ".lt-wrap .card-banca{font-size:12px;font-weight:600;color:var(--text3);text-transform:uppercase;margin-top:3px}",
        ".lt-wrap .card-cargo{font-size:13px;color:var(--text2);margin-top:4px}",
        ".lt-wrap .card-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:14px 0}",
        ".lt-wrap .card-stat{background:var(--bg3);border:1px solid var(--border);border-radius:8px;padding:8px;text-align:center}",
        ".lt-wrap .card-stat-val{font-family:var(--font-monospace,monospace);font-size:15px;font-weight:700;color:var(--accent)}",
        ".lt-wrap .card-stat-label{font-size:10px;color:var(--text3);text-transform:uppercase;margin-top:2px}",
        ".lt-wrap .card-prog-head{font-size:11px;color:var(--text3);margin-bottom:6px}",
        ".lt-wrap .card-prog-main{display:flex;justify-content:space-between;gap:8px}",
        ".lt-wrap .card-prog-total{font-family:var(--font-monospace,monospace)}",
        ".lt-wrap .card-prog-bar{height:5px;border-radius:5px;background:var(--border);overflow:hidden}",
        ".lt-wrap .card-prog-fill{height:100%;background:linear-gradient(135deg,var(--accent),var(--accent2))}",
        ".lt-wrap .card-footer{display:flex;align-items:center;justify-content:space-between;gap:8px;",
        "padding:12px 20px;border-top:1px solid var(--border);background:rgba(255,255,255,.01);margin-top:auto}",
        ".lt-wrap .card-last-study{font-size:11px;color:var(--text3)}",
        ".lt-wrap .card-enter{display:flex;align-items:center;gap:5px;font-size:12px;font-weight:600;color:var(--accent)}",
        ".lt-wrap .table-card{background:var(--bg2);border:1px solid var(--border);border-radius:14px;padding:14px;margin-bottom:14px}",
        ".lt-wrap .lt-modulo.foco{border-color:var(--accent);box-shadow:0 0 0 2px rgba(124,108,255,.22)}",
        ".lt-wrap .card-header{display:flex;align-items:center;justify-content:space-between;gap:8px;",
        "padding:16px 20px;border-bottom:1px solid var(--border);flex-wrap:wrap}",
        ".lt-wrap .card-title{font-size:14px;font-weight:700;color:var(--text)}",
        ".lt-wrap .card-sub{font-size:12px;color:var(--text3);margin-top:2px}",
        ".lt-bar{height:6px;background:var(--border);border-radius:99px;margin:10px 0;overflow:hidden}",
        ".lt-bar>div{height:100%;background:var(--green);border-radius:99px}",
        ".lt-bar-global{margin:0 0 16px}",
        ".lt-lista{display:flex;flex-direction:column;gap:4px}",
        ".lt-linha{display:flex;flex-wrap:wrap;gap:8px;align-items:center;cursor:pointer;",
        "border-top:1px solid var(--border);padding:10px 4px;font-size:12px}",
        ".lt-linha:hover{background:rgba(79,142,247,.08);border-radius:8px}",
        ".lt-num{color:var(--text3);font-family:var(--font-monospace,monospace);font-size:11px}",
        ".lt-linha-nome{flex:1 1 180px;overflow-wrap:anywhere}",
        ".lt-linha-nome.vista{color:var(--green)}",
        ".lt-linha-acoes{display:flex;flex-wrap:wrap;gap:4px}",
        ".lt-tag{font-size:10px;color:var(--text3);border:1px solid var(--border);border-radius:6px;padding:1px 5px;white-space:nowrap}",
        ".lt-tag.ok{color:var(--green);border-color:var(--green)}",
        ".lt-material-list{display:flex;flex-direction:column;gap:8px}",
        ".lt-material-row{display:flex;gap:6px;align-items:stretch;width:100%;min-width:0}",
        ".lt-material-row .materials-access-btn{flex:1 1 auto;min-width:0;overflow:hidden}",
        ".lt-material-row .lt-mini.danger{flex:none;padding:6px 10px}",
        ".lt-card-item{border:1px solid var(--border);border-radius:10px;padding:10px;margin:8px 0;",
        "background:var(--bg3);display:flex;flex-direction:column;gap:6px}",
        ".lt-card-meta{display:flex;gap:6px;flex-wrap:wrap}",
        ".lt-card-frente{font-weight:700;font-size:13px;color:var(--text);overflow-wrap:anywhere}",
        ".lt-card-verso{font-size:12px;color:var(--text3);overflow-wrap:anywhere}",
        ".lt-card-actions{display:flex;flex-wrap:wrap;gap:6px;align-items:center}",
        ".lt-wrap .materials-access-btn{display:flex;align-items:center;gap:8px;min-height:34px;padding:8px 12px;",
        "border:1px solid var(--border2);border-radius:8px;background:var(--bg3);color:var(--text2);",
        "font-size:12px;font-weight:800;cursor:pointer;width:100%;text-align:left;font-family:inherit}",
        ".lt-wrap .materials-access-btn:hover{border-color:var(--accent);color:var(--accent);background:rgba(79,142,247,.08)}",
        ".lt-wrap .materials-access-logo{font-size:16px}",
        ".lt-wrap .materials-access-logo.pdf{color:var(--yellow)}",
        ".lt-wrap .materials-access-title{flex:1 1 auto;min-width:0;overflow:hidden;",
        "text-overflow:ellipsis;white-space:nowrap}",
        ".lt-wrap .materials-access-count{border-radius:999px;background:rgba(79,142,247,.12);color:var(--accent);",
        "font-family:var(--font-monospace,monospace);font-size:10px;font-weight:900;padding:2px 8px}",
        ".lt-controle{display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding:14px 20px}",
        ".lt-check{display:flex;gap:6px;align-items:center;font-size:12px;cursor:pointer}",
        ".lt-campo{font-size:11px;color:var(--text3);display:flex;gap:6px;align-items:center}",
        ".lt-nota{width:70px;background:var(--bg3);border:1px solid var(--border);color:var(--text);",
        "border-radius:6px;padding:4px 6px;font-size:11px}",
        ".lt-aula-meta{font-size:10px;color:var(--text3);padding:0 20px 14px;overflow-wrap:anywhere}",
        "@media (max-width:820px),(max-height:500px){",
        " .lt-wrap{padding:12px;height:auto;min-height:100%}",
        " .lt-wrap h1{font-size:18px}",
        " .lt-wrap .cards-grid{grid-template-columns:1fr}",
        " .lt-stats{gap:8px}",
        " .lt-stat{flex:1 1 45%;padding:10px}",
        " .lt-wrap .card-body{padding:14px}",
        " .lt-wrap .card-footer{padding:10px 14px}",
        " .lt-linha-acoes{width:100%}",
        "}",
        "/* Formul\xE1rios nativos (fora da view) */",
        "body[data-lt-theme]{--lt-modal-bg:var(--lt-bg2,#12141c);--lt-modal-line:var(--lt-border2,#343a52);",
        "--lt-modal-text:var(--lt-text,#eef0f8);--lt-modal-muted:var(--lt-text3,#a9aec7)}",
        ".lt-modal-desc{font-size:12px;color:var(--lt-modal-muted,#a9aec7);margin:4px 0 12px}",
        ".lt-modal-label{display:block;font-size:12px;font-weight:600;margin:10px 0 4px;}",
        ".lt-modal-label + input,.lt-modal-label + textarea,.lt-modal-label + select{width:100%;box-sizing:border-box;",
        "padding:8px;border-radius:8px;border:1px solid var(--lt-modal-line,#343a52);",
        "background:var(--lt-modal-bg,#12141c);color:var(--lt-modal-text,#eef0f8);font-family:inherit;font-size:13px}",
        ".lt-modal-label + textarea{min-height:60px;resize:vertical}",
        ".lt-fc-bloco{display:flex;flex-direction:column;min-width:0}",
        ".lt-fc-toolbar{display:flex;flex-wrap:wrap;gap:4px;padding:6px;",
        "border:1px solid var(--lt-modal-line,#343a52);border-bottom:none;border-radius:8px 8px 0 0;",
        "background:var(--bg3,#1b1f2c)}",
        ".lt-fc-toolbar button{font-size:11px;padding:4px 8px;border-radius:6px;",
        "border:1px solid var(--lt-modal-line,#343a52);background:transparent;",
        "color:var(--lt-modal-text,#eef0f8);cursor:pointer;font-family:inherit}",
        ".lt-fc-editor{min-height:110px;padding:10px;overflow:auto;",
        "border:1px solid var(--lt-modal-line,#343a52);border-radius:0 0 8px 8px;",
        "background:var(--lt-modal-bg,#12141c);color:var(--lt-modal-text,#eef0f8);",
        "font-size:13px;line-height:1.5}",
        ".lt-fc-editor ul,.lt-fc-editor ol{padding-left:22px;margin:0}",
        ".lt-fc-editor img,.lt-card-frente img,.lt-card-verso img{max-width:100%;height:auto;",
        "display:block;margin:6px 0;border-radius:8px;border:1px solid var(--lt-modal-line,#343a52)}",
        ".lt-fc-toolbar button.lt-fc-style{background:var(--bg3,#1b1f2c);",
        "border-color:var(--lt-accent,#8b6cff);color:var(--lt-modal-text,#eef0f8);font-weight:700}",
        ".lt-fc-matematica{display:flex;flex-wrap:wrap;gap:4px;padding:6px;",
        "border-bottom:1px solid var(--lt-modal-line,#343a52);background:var(--bg3,#1b1f2c)}",
        ".lt-fc-matematica button{min-width:34px;font-size:14px;padding:6px;border-radius:6px;",
        "border:1px solid var(--lt-modal-line,#343a52);background:transparent;",
        "color:var(--lt-modal-text,#eef0f8);cursor:pointer;font-family:inherit}",
        ".lt-fc-editor pre,.lt-fc-editor blockquote,.lt-fc-editor h3{margin:6px 0}",
        ".lt-fc-editor pre{background:rgba(0,0,0,.25);padding:8px;border-radius:6px;white-space:pre-wrap}",
        ".lt-fc-editor blockquote{border-left:3px solid var(--lt-accent,#8b6cff);padding-left:10px}",
        ".lt-fc-inputrow{display:flex;gap:6px;margin:4px 0 8px}",
        ".lt-origem-opcoes{display:flex;flex-direction:column;gap:8px;margin:10px 0}",
        ".lt-origem-btn{display:flex;flex-direction:column;gap:4px;align-items:flex-start;",
        "padding:12px;border-radius:10px;border:1px solid var(--lt-modal-line,#343a52);",
        "background:var(--lt-modal-bg,#12141c);color:var(--lt-modal-text,#eef0f8);",
        "cursor:pointer;text-align:left;font-family:inherit;font-size:13px}",
        ".lt-origem-btn:hover{border-color:var(--lt-accent,#8b6cff)}",
        ".lt-origem-titulo{font-weight:700;font-size:14px}",
        ".lt-origem-btn .lt-modal-desc{white-space:normal;overflow:visible;text-overflow:clip}",
        ".lt-file-input{max-width:100%;font-size:11px;margin-top:8px;color:var(--lt-modal-text,#eef0f8)}",
        ".lt-externa-preview{max-width:100%;max-height:140px;display:block;margin-top:8px;",
        "border-radius:8px;border:1px solid var(--lt-modal-line,#343a52);object-fit:contain}",
        ".lt-fc-inputrow input{flex:1 1 auto;padding:6px;border-radius:6px;",
        "border:1px solid var(--lt-modal-line,#343a52);background:var(--lt-modal-bg,#12141c);",
        "color:var(--lt-modal-text,#eef0f8)}",
        ".lt-modal-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:16px}",
        ".lt-vis-list{display:flex;flex-direction:column;gap:6px;max-height:50vh;overflow:auto;",
        "border:1px solid var(--lt-modal-line,#343a52);border-radius:8px;padding:8px}",
        ".lt-vis-row{display:flex;gap:8px;align-items:center;font-size:12px;padding:4px 0}",
        ".lt-tema-opcao{display:flex;gap:10px;align-items:flex-start;padding:10px;margin:6px 0;",
        "border:1px solid var(--lt-modal-line,#343a52);border-radius:10px;background:var(--lt-modal-bg,#12141c);cursor:pointer}",
        ".lt-tema-opcao:hover{border-color:var(--lt-accent,#8b6cff)}",
        ".lt-tema-info{flex:1 1 auto;color:var(--lt-modal-text,#eef0f8);font-size:13px}",
        ".lt-tema-info .lt-modal-desc{margin:3px 0 0}",
        ".lt-tema-swatches{display:flex;gap:3px}",
        ".lt-tema-swatch{display:block;width:14px;height:24px;border-radius:4px;border:1px solid rgba(255,255,255,.15)}",
        ".suggestion-item.lt-image-suggestion,.lt-image-suggestion{display:flex;gap:10px;align-items:center}",
        ".lt-image-thumb{width:38px;height:38px;object-fit:cover;border-radius:6px;",
        "border:1px solid var(--lt-modal-line,#343a52);background:var(--lt-modal-bg,#12141c);flex:none}",
        ".lt-image-path{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px}",
        /* Nenhum rótulo de botão pode passar para fora da própria caixa. */
        ".lt-btn,.lt-mini,.lt-origem-btn,.lt-modal-actions button,.materials-access-btn,",
        ".card-enter{box-sizing:border-box;max-width:100%;min-width:0;overflow:hidden;",
        "text-overflow:ellipsis;white-space:nowrap}",
        ".lt-top-btns,.lt-card-actions,.lt-modal-actions,.lt-fc-toolbar,",
        ".lt-controle,.lt-card-actions{flex-wrap:wrap;min-width:0}",
        ".lt-top .lt-btn{min-width:30px}",
        ".lt-mini{min-width:26px}",
        ".lt-origem-btn{white-space:normal;overflow:visible;text-overflow:clip;height:auto;",
        "min-height:54px;padding:10px 12px;flex:none;gap:3px}",
        ".lt-origem-titulo{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}",
        ".lt-origem-btn .lt-modal-desc{white-space:normal;overflow:visible;",
        "text-overflow:clip;line-height:1.3}",
        Themes2.themeCss()
      ].join("\n");
      global.LabTeslaStyle = CSS2;
      if (typeof module2 !== "undefined" && module2.exports) module2.exports = CSS2;
    })(typeof window !== "undefined" ? window : globalThis);
  }
});

// src/templates.js
var require_templates = __commonJS({
  "src/templates.js"(exports2, module2) {
    (function(global) {
      "use strict";
      var TEMPLATE_CURSO = [
        "---",
        "tipo: curso",
        "Imagens:",
        "Status: N\xE3o Iniciado",
        "Categoria de Estudos:",
        "Informa\xE7\xF5es:",
        "URL:",
        "Aulas Assistidas:",
        "Total de aulas: 0",
        "Brain:",
        '  - "[[Cursos & Estudos|Cursos & Estudos]]"',
        "tags:",
        "  - CursosEstudos",
        "Excluso: Template  curso",
        'banner: "[[Aula 1 - Bem-vindo ao Portal de Ensino.png]]"',
        "---",
        "---",
        "",
        "",
        "```button",
        "name Novo Estudo",
        "type command",
        "action QuickAdd: Novo Estudo",
        "",
        "```",
        "",
        "",
        ""
      ].join("\n");
      var TEMPLATE_AULA = [
        "---",
        "tipo: tarefa de curso",
        "Feito:",
        "Link da Aula:",
        "pdfs:",
        "Cursos:",
        "M\xF3dulo:",
        "mat\xE9ria do concurso:",
        "assunto da mat\xE9ria:",
        "data:",
        "tags:",
        "  - notacursosestudos",
        "Brain:",
        'banner: "[[Pasted image 20260913175233.png]]"',
        '"-":',
        "---",
        "```button",
        "name Mapa Conceitual",
        "type command",
        "action QuickAdd: Mapa Conceitual",
        "",
        "```",
        "```button",
        "name Mapa Conceitual Canvas",
        "type command",
        "action QuickAdd: Novo Canva de Estudo Cursos",
        "",
        "```",
        "---"
      ].join("\n");
      var api = { TEMPLATE_CURSO, TEMPLATE_AULA };
      global.LabTeslaTemplates = api;
      if (typeof module2 !== "undefined" && module2.exports) module2.exports = api;
    })(typeof window !== "undefined" ? window : globalThis);
  }
});

// src/note-writer.js
var require_note_writer = __commonJS({
  "src/note-writer.js"(exports2, module2) {
    (function(global) {
      "use strict";
      function wikiPdf(v) {
        const s = String(v == null ? "" : v).trim();
        if (!s) return "";
        if (/^https?:\/\//i.test(s) || /^\[\[.*\]\]$/.test(s)) return s;
        return "[[" + s + "]]";
      }
      var TEMPLATE_PADRAO = require_templates().TEMPLATE_AULA;
      function escReg(s) {
        return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      }
      function yamlValor(v) {
        var s = String(v == null ? "" : v);
        if (!s) return "";
        if (/^[[{&*!|>'"%@`]/.test(s) || /:\s|[\n\r]/.test(s) || /^\s|\s$/.test(s)) {
          return '"' + s.replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"';
        }
        return s;
      }
      function frontmatterRange(lines) {
        if (!lines.length || lines[0].trim() !== "---") return null;
        for (var i = 1; i < lines.length; i++) {
          if (lines[i].trim() === "---") return { inicio: 0, fim: i };
        }
        return null;
      }
      function setKey(text, key, linhas) {
        var nl = text.indexOf("\r\n") > -1 ? "\r\n" : "\n";
        var lines = text.split(/\r?\n/);
        var r = frontmatterRange(lines);
        if (!r) return text;
        var alvo = new RegExp("^" + escReg(key) + "\\s*:");
        var idx = -1;
        for (var i = 1; i < r.fim; i++) {
          if (alvo.test(lines[i])) {
            idx = i;
            break;
          }
        }
        var novas = Array.isArray(linhas) ? linhas : [key + ": " + yamlValor(linhas)];
        if (idx >= 0) {
          var j = idx + 1;
          while (j < r.fim && /^\s+/.test(lines[j]) && !/^\s+[A-Za-zÀ-ÿ_][\wÀ-ÿ_-]*\s*:/.test(lines[j])) j++;
          lines.splice(idx, j - idx, novas.join(nl));
        } else {
          lines.splice(r.fim, 0, novas.join(nl));
        }
        return lines.join(nl);
      }
      function atualizarFrontmatter(text, patches) {
        Object.keys(patches || {}).forEach(function(k) {
          var v = patches[k];
          if (k === "Cursos") {
            var nomes = Array.isArray(v) ? v : [v];
            var linhas = ["Cursos:"].concat(nomes.map(function(n) {
              return "  - " + yamlValor("[[" + n + "]]");
            }));
            text = setKey(text, "Cursos", linhas);
          } else if (k === "pdfs") {
            var pdfs = Array.isArray(v) ? v : v ? [v] : [];
            var linhas2 = ["pdfs:"].concat(pdfs.map(function(p) {
              return "  - " + yamlValor(p);
            }));
            text = setKey(text, "pdfs", linhas2);
          } else {
            text = setKey(text, k, v);
          }
        });
        return text;
      }
      function buildNote(template, dados) {
        var base = template && template.trim() ? template : TEMPLATE_PADRAO;
        var titulo = dados.nomeAula || "Aula";
        var patches = {
          "Feito": !!dados.vista,
          "Link da Aula": dados.linkVideo || "",
          "Cursos": dados.nomeCurso || "Curso sem nome",
          "M\xF3dulo": dados.nomeModulo || "M\xF3dulo sem nome",
          "Categoria de Estudos": dados.categoria || "",
          "pdfs": (dados.pdfs || []).map(wikiPdf)
        };
        if (dados.banner) patches.banner = dados.banner;
        var texto = atualizarFrontmatter(base, patches);
        if (texto.indexOf("{{TITULO}}") > -1) {
          texto = texto.replace("{{TITULO}}", titulo);
        } else if (!/^#\s/m.test(texto.replace(/^---[\s\S]*?---/, ""))) {
          texto = texto.replace(/\n---\s*(?:\r?\n)/, "\n---\n\n# " + titulo + "\n");
        }
        return texto;
      }
      function nomeArquivo(nome) {
        return String(nome || "aula").replace(/[\\/:*?"<>|]/g, " ").replace(/\s+/g, " ").trim().slice(0, 120) + ".md";
      }
      function caminhoUnico(pasta, nome, existe) {
        var base = nome.replace(/\.md$/i, "");
        var candidato = (pasta ? pasta.replace(/\\/g, "/").replace(/\/+$/, "") + "/" : "") + nome;
        var n = 2;
        while (existe(candidato)) {
          candidato = (pasta ? pasta.replace(/\\/g, "/").replace(/\/+$/, "") + "/" : "") + base + "-" + n + ".md";
          n++;
        }
        return candidato;
      }
      var api = {
        TEMPLATE_PADRAO,
        wikiPdf,
        yamlValor,
        setKey,
        atualizarFrontmatter,
        buildNote,
        nomeArquivo,
        caminhoUnico
      };
      global.LabTeslaNote = api;
      if (typeof module2 !== "undefined" && module2.exports) module2.exports = api;
    })(typeof window !== "undefined" ? window : globalThis);
  }
});

// src/entry.js
var { Plugin, ItemView, Notice, Modal, FuzzySuggestModal } = require("obsidian");
var core = require_core();
var ui = require_ui();
var CSS = require_style();
var Note = require_note_writer();
var Themes = require_themes();
var Templates = require_templates();
var VIEW_TYPE = "laboratorio-tesla-view";
var STYLE_ID = "lt-lab-style";
var FormModal = class extends Modal {
  constructor(app, opts) {
    super(app);
    this.opts = opts || {};
  }
  onOpen() {
    const o = this.opts;
    const el = this.contentEl;
    el.createEl("h2", { text: o.title || "Informe os dados" });
    if (o.desc) el.createEl("p", { text: o.desc, cls: "lt-modal-desc" });
    this.inputs = {};
    (o.fields || []).forEach((f) => {
      el.createEl("label", { text: f.label, cls: "lt-modal-label" });
      let input;
      if (f.type === "select") {
        input = el.createEl("select");
        (f.options || []).forEach((op) => {
          const valor = typeof op === "string" ? op : op.value;
          const rotulo = typeof op === "string" ? op : op.label || op.value;
          input.createEl("option", { value: valor, text: rotulo });
        });
        if (f.value) input.value = f.value;
      } else if (f.type === "textarea") {
        input = el.createEl("textarea");
        if (f.value) input.value = f.value;
        if (f.placeholder) input.placeholder = f.placeholder;
      } else {
        input = el.createEl("input", { type: f.type || "text" });
        if (f.value) input.value = f.value;
        if (f.placeholder) input.placeholder = f.placeholder;
      }
      this.inputs[f.key] = input;
    });
    const row = el.createDiv({ cls: "lt-modal-actions" });
    (o.extra || []).forEach((x) => {
      row.createEl("button", { text: x.label }).onclick = () => {
        const v = {};
        Object.keys(this.inputs).forEach((k) => {
          v[k] = String(this.inputs[k].value || "").trim();
        });
        this.close();
        x.onClick(v);
      };
    });
    row.createEl("button", { text: "Cancelar" }).onclick = () => this.close();
    row.createEl("button", { text: o.ok || "Salvar", cls: "mod-cta" }).onclick = () => {
      const v = {};
      Object.keys(this.inputs).forEach((k) => {
        v[k] = String(this.inputs[k].value || "").trim();
      });
      this.close();
      if (o.onSubmit) o.onSubmit(v);
    };
  }
  onClose() {
    this.contentEl.empty();
  }
};
var EstiloModal = class extends Modal {
  constructor(app, atual, aoEscolher) {
    super(app);
    this.atual = atual;
    this.aoEscolher = aoEscolher;
  }
  onOpen() {
    const el = this.contentEl;
    el.createEl("h2", { text: "Estilo do texto" });
    const opcoes = el.createDiv({ cls: "lt-vis-list" });
    [
      ["Normal", "p"],
      ["T\xEDtulo", "h3"],
      ["Cita\xE7\xE3o", "blockquote"],
      ["C\xF3digo", "pre"]
    ].forEach(([nome, tag]) => {
      const linha = opcoes.createEl("label", { cls: "lt-vis-row" });
      const radio = linha.createEl("input", { type: "radio", attr: { name: "lt-estilo" } });
      radio.value = nome;
      radio.checked = nome === this.atual;
      radio.onchange = () => {
        this.close();
        this.aoEscolher(nome, tag);
      };
      linha.createSpan({ text: nome });
    });
    const row = el.createDiv({ cls: "lt-modal-actions" });
    row.createEl("button", { text: "Cancelar" }).onclick = () => this.close();
  }
  onClose() {
    this.contentEl.empty();
  }
};
var OrigemImagemModal = class extends Modal {
  constructor(app, aoInterna, aoExterna) {
    super(app);
    this.aoInterna = aoInterna;
    this.aoExterna = aoExterna;
  }
  onOpen() {
    const el = this.contentEl;
    el.createEl("h2", { text: "Origem da imagem" });
    el.createEl("p", {
      text: "Escolha de onde vem a imagem.",
      cls: "lt-modal-desc"
    });
    const opcoes = el.createDiv({ cls: "lt-origem-opcoes" });
    const interna = opcoes.createEl("button", { cls: "lt-origem-btn" });
    interna.createEl("span", { text: "\u{1F3E6} Interna", cls: "lt-origem-titulo" });
    interna.createEl("span", { text: "imagens do vault", cls: "lt-modal-desc" });
    interna.onclick = () => {
      this.close();
      this.aoInterna();
    };
    const externa = opcoes.createEl("button", { cls: "lt-origem-btn" });
    externa.createEl("span", { text: "\u{1F310} Externa", cls: "lt-origem-titulo" });
    externa.createEl("span", { text: "URL ou arquivo do dispositivo", cls: "lt-modal-desc" });
    externa.onclick = () => {
      this.close();
      this.aoExterna();
    };
    const row = el.createDiv({ cls: "lt-modal-actions" });
    row.createEl("button", { text: "Cancelar" }).onclick = () => this.close();
  }
  onClose() {
    this.contentEl.empty();
  }
};
var ImagemExternaModal = class extends Modal {
  constructor(app, aoEscolher) {
    super(app);
    this.aoEscolher = aoEscolher;
    this.valor = "";
  }
  onOpen() {
    const el = this.contentEl;
    el.createEl("h2", { text: "Imagem externa" });
    el.createEl("p", {
      text: "Cole uma URL de imagem ou escolha um arquivo do dispositivo (celular ou computador).",
      cls: "lt-modal-desc"
    });
    el.createEl("label", { text: "URL da imagem", cls: "lt-modal-label" });
    this.url = el.createEl("input", { type: "text" });
    this.url.placeholder = "https://.../imagem.png";
    this.arquivo = el.createEl("input", { type: "file", attr: { accept: "image/*" }, cls: "lt-file-input" });
    const botaoArquivo = el.createEl("button", { text: "\u{1F4C1} Escolher arquivo do dispositivo" });
    botaoArquivo.onclick = () => this.arquivo.click();
    this.preview = el.createEl("img", { cls: "lt-externa-preview", attr: { alt: "" } });
    this.preview.style.display = "none";
    this.arquivo.onchange = () => {
      const f = this.arquivo.files && this.arquivo.files[0];
      if (!f) return;
      const leitor = new FileReader();
      leitor.onload = () => {
        this.valor = String(leitor.result);
        this.preview.src = this.valor;
        this.preview.style.display = "block";
        this.url.value = "";
      };
      leitor.readAsDataURL(f);
    };
    const row = el.createDiv({ cls: "lt-modal-actions" });
    row.createEl("button", { text: "Cancelar" }).onclick = () => this.close();
    row.createEl("button", { text: "Usar imagem", cls: "mod-cta" }).onclick = () => {
      const valor = this.valor || String(this.url.value || "").trim();
      if (!valor) {
        new Notice("Informe uma URL ou escolha um arquivo.");
        return;
      }
      this.close();
      if (this.aoEscolher) this.aoEscolher(valor);
    };
  }
  onClose() {
    this.contentEl.empty();
  }
};
var FlashcardModal = class extends Modal {
  constructor(app, opts) {
    super(app);
    this.opts = opts || {};
    this.card = opts.card || null;
  }
  _editor(rotulo, valor) {
    const el = this.contentEl;
    el.createEl("label", { text: rotulo, cls: "lt-modal-label" });
    const bloco = el.createDiv({ cls: "lt-fc-bloco" });
    const bar = bloco.createDiv({ cls: "lt-fc-toolbar" });
    const editor = bloco.createDiv({ cls: "lt-fc-editor", attr: { contenteditable: "true" } });
    editor.innerHTML = valor || "";
    let selecaoSalva = null;
    const guardarSelecao = () => {
      const s = window.getSelection();
      if (s && s.rangeCount && editor.contains(s.anchorNode)) {
        selecaoSalva = s.getRangeAt(0).cloneRange();
      }
    };
    const restaurarSelecao = () => {
      editor.focus();
      if (selecaoSalva) {
        try {
          const s = window.getSelection();
          s.removeAllRanges();
          s.addRange(selecaoSalva);
        } catch (e) {
        }
      }
    };
    ["keyup", "mouseup", "input"].forEach((ev) => editor.addEventListener(ev, guardarSelecao));
    const executar = (cmd, parametro) => {
      restaurarSelecao();
      if (cmd === "removeFormat") {
        const s = window.getSelection();
        if (!s || s.isCollapsed || !String(s.toString()).trim()) {
          const range = document.createRange();
          range.selectNodeContents(editor);
          const s2 = window.getSelection();
          s2.removeAllRanges();
          s2.addRange(range);
        }
      }
      const ok = document.execCommand(cmd, false, parametro || null);
      if (cmd === "formatBlock" && !ok) {
        const s = window.getSelection();
        let no = s && s.anchorNode;
        const blocos = ["P", "DIV", "H1", "H2", "H3", "BLOCKQUOTE", "PRE"];
        while (no && no !== editor && blocos.indexOf(no.nodeName) === -1) {
          no = no.parentNode;
        }
        if (no && no !== editor) {
          const novo = document.createElement(parametro);
          novo.innerHTML = no.innerHTML;
          no.replaceWith(novo);
        }
      }
      guardarSelecao();
    };
    const formatos = [
      ["B", "bold"],
      ["I", "italic"],
      ["U", "underline"],
      ["S", "strikeThrough"],
      ["1.", "insertOrderedList"],
      ["\u2022", "insertUnorderedList"],
      ["TX", "removeFormat"]
    ];
    formatos.forEach(([rotuloBotao, cmd]) => {
      const b = bar.createEl("button", { text: rotuloBotao });
      b.onmousedown = (ev) => ev.preventDefault();
      b.onclick = () => executar(cmd, null);
    });
    let estiloAtual = "Normal";
    const estiloBtn = bar.createEl("button", { text: "Normal", cls: "lt-fc-style" });
    estiloBtn.onmousedown = (ev) => ev.preventDefault();
    estiloBtn.onclick = () => {
      new EstiloModal(this.app, estiloAtual, (nome, tag) => {
        estiloAtual = nome;
        estiloBtn.textContent = nome;
        executar("formatBlock", tag);
      }).open();
    };
    const matBtn = bar.createEl("button", { text: "\u221A\u03C0" });
    matBtn.onmousedown = (ev) => ev.preventDefault();
    matBtn.onclick = () => {
      let paleta = bloco.querySelector(".lt-fc-matematica");
      if (!paleta) {
        paleta = bloco.createDiv({ cls: "lt-fc-matematica" });
        bloco.insertBefore(paleta, editor);
        [
          "\u221A",
          "\u221B",
          "\u221C",
          "\u03C0",
          "\xB1",
          "\xD7",
          "\xF7",
          "\u2260",
          "\u2264",
          "\u2265",
          "\u2248",
          "\u221E",
          "\u03A3",
          "\u222B",
          "\u0394",
          "\u0398",
          "\u03A9",
          "\xB2",
          "\xB3",
          "\xBD",
          "\xBC",
          "\xBE",
          "\xB0",
          "\u2192",
          "\u2194",
          "\u2234"
        ].forEach((simbolo) => {
          const b = paleta.createEl("button", { text: simbolo });
          b.onmousedown = (ev) => ev.preventDefault();
          b.onclick = () => {
            restaurarSelecao();
            document.execCommand("insertText", false, simbolo);
            guardarSelecao();
          };
        });
      } else {
        paleta.remove();
      }
    };
    const linkBtn = bar.createEl("button", { text: "LINK" });
    linkBtn.onmousedown = (ev) => ev.preventDefault();
    linkBtn.onclick = () => {
      let linha = bloco.querySelector(".lt-fc-inputrow");
      if (!linha) linha = bloco.createDiv({ cls: "lt-fc-inputrow" });
      bloco.insertBefore(linha, editor);
      linha.empty();
      const campo = linha.createEl("input", { type: "text" });
      campo.placeholder = "https://...";
      const aplicar = linha.createEl("button", { text: "Aplicar" });
      aplicar.onclick = () => {
        restaurarSelecao();
        let url = String(campo.value || "").trim();
        if (!url) return;
        if (!/^[a-z][a-z0-9+.-]*:/i.test(url)) url = "https://" + url;
        const s = window.getSelection();
        const texto = String(s ? s.toString() : "").trim();
        const seguro = url.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
        if (texto) {
          document.execCommand("createLink", false, url);
        } else {
          const rotulo2 = url.replace(/^https?:\/\//i, "").slice(0, 48).replace(/&/g, "&amp;").replace(/</g, "&lt;");
          document.execCommand("insertHTML", false, '<a href="' + seguro + '">' + rotulo2 + "</a>");
        }
        guardarSelecao();
        linha.remove();
      };
    };
    const imagemBtn = bar.createEl("button", { text: "IMAGEM" });
    imagemBtn.onmousedown = (ev) => ev.preventDefault();
    imagemBtn.onclick = () => {
      const interna = () => new ImagePickerModal(this.app, (caminho) => {
        let url = caminho;
        try {
          url = this.app.vault.adapter.getResourcePath(caminho);
        } catch (e) {
        }
        restaurarSelecao();
        document.execCommand("insertImage", false, url);
      }).open();
      const externa = () => new ImagemExternaModal(this.app, async (valor2) => {
        let url = valor2;
        if (this.opts.importarImagem) {
          try {
            url = await this.opts.importarImagem(valor2) || valor2;
          } catch (e) {
          }
        }
        restaurarSelecao();
        document.execCommand("insertImage", false, url);
      }).open();
      new OrigemImagemModal(this.app, interna, externa).open();
    };
    editor.addEventListener("paste", (ev) => {
      const itens = ev.clipboardData && ev.clipboardData.items || [];
      for (const item of itens) {
        if (item.type && item.type.indexOf("image/") === 0) {
          const arquivo = item.getAsFile();
          if (!arquivo) continue;
          let selecao = null;
          const sel = window.getSelection();
          if (sel && sel.rangeCount) selecao = sel.getRangeAt(0).cloneRange();
          const leitor = new FileReader();
          leitor.onload = () => {
            editor.focus();
            if (selecao) {
              const s = window.getSelection();
              s.removeAllRanges();
              s.addRange(selecao);
            }
            document.execCommand("insertImage", false, leitor.result);
          };
          leitor.readAsDataURL(arquivo);
          ev.preventDefault();
          return;
        }
      }
    });
    return editor;
  }
  onOpen() {
    const el = this.contentEl;
    el.createEl("h2", { text: this.card ? "Editar flashcard" : "Novo Flashcard" });
    el.createEl("p", {
      text: "Dica: IMAGEM abre as op\xE7\xF5es interna (cofre) ou externa (URL/arquivo); voc\xEA tamb\xE9m pode colar com Ctrl+V.",
      cls: "lt-modal-desc"
    });
    el.createEl("label", { text: "TIPO", cls: "lt-modal-label" });
    this.tipo = el.createEl("select");
    ["Flip", "Normal", "Conceito", "Defini\xE7\xE3o", "F\xF3rmula", "Pergunta"].forEach((t) => {
      this.tipo.createEl("option", { value: t, text: t });
    });
    this.tipo.value = this.card && this.card.tipo || "Normal";
    this.frente = this._editor("FRENTE / PERGUNTA", this.card && this.card.frente || "");
    this.verso = this._editor("VERSO / RESPOSTA", this.card && this.card.verso || "");
    el.createEl("label", { text: "TAGS", cls: "lt-modal-label" });
    this.tags = el.createEl("input", { type: "text" });
    this.tags.placeholder = "separe por v\xEDrgula";
    this.tags.value = (this.card && this.card.tags || []).join(", ");
    const row = el.createDiv({ cls: "lt-modal-actions" });
    row.createEl("button", { text: "Cancelar" }).onclick = () => this.close();
    row.createEl("button", { text: "Salvar card", cls: "mod-cta" }).onclick = () => {
      const frente = this.frente.innerHTML.trim();
      const verso = this.verso.innerHTML.trim();
      if (!frente) {
        new Notice("Escreva a frente do flashcard.");
        return;
      }
      const tags = String(this.tags.value || "").split(",").map((s) => s.trim()).filter(Boolean);
      const dados = { tipo: this.tipo.value, tags, frente, verso };
      this.close();
      if (this.opts.onSubmit) this.opts.onSubmit(dados);
    };
  }
  onClose() {
    this.contentEl.empty();
  }
};
var ConfirmModal = class extends Modal {
  constructor(app, titulo, mensagem, aoConfirmar) {
    super(app);
    this.titulo = titulo;
    this.mensagem = mensagem;
    this.aoConfirmar = aoConfirmar;
  }
  onOpen() {
    const el = this.contentEl;
    el.createEl("h2", { text: this.titulo });
    el.createEl("p", { text: this.mensagem, cls: "lt-modal-desc" });
    const row = el.createDiv({ cls: "lt-modal-actions" });
    row.createEl("button", { text: "Cancelar" }).onclick = () => this.close();
    row.createEl("button", { text: "Excluir", cls: "mod-warning" }).onclick = () => {
      this.close();
      this.aoConfirmar();
    };
  }
  onClose() {
    this.contentEl.empty();
  }
};
var TemaModal = class extends Modal {
  constructor(app, atual, onEscolher) {
    super(app);
    this.atual = atual;
    this.onEscolher = onEscolher;
    this.selecionado = atual;
  }
  onOpen() {
    const el = this.contentEl;
    el.createEl("h2", { text: "Tema do Laborat\xF3rio de Tesla" });
    el.createEl("p", {
      text: "Escolha como o painel e os formul\xE1rios devem aparecer. Voc\xEA pode trocar quando quiser.",
      cls: "lt-modal-desc"
    });
    Themes.TEMAS.slice().sort((a, b) => (a.claro ? 1 : 0) - (b.claro ? 1 : 0)).forEach((t) => {
      const linha = el.createDiv({ cls: "lt-tema-opcao" });
      const radio = linha.createEl("input", { type: "radio", attr: { name: "lt-tema" } });
      radio.value = t.id;
      radio.checked = t.id === this.atual;
      radio.onchange = () => {
        this.selecionado = t.id;
      };
      const info = linha.createDiv({ cls: "lt-tema-info" });
      info.createEl("b", { text: t.nome });
      info.createEl("div", { text: t.desc, cls: "lt-modal-desc" });
      const swatches = linha.createDiv({ cls: "lt-tema-swatches" });
      [t.cores.bg2, t.cores.accent, t.cores.accent2, t.cores.green].forEach((c) => {
        swatches.createSpan({ cls: "lt-tema-swatch" }).style.background = c;
      });
    });
    const row = el.createDiv({ cls: "lt-modal-actions" });
    row.createEl("button", { text: "Cancelar" }).onclick = () => this.close();
    row.createEl("button", { text: "Aplicar", cls: "mod-cta" }).onclick = () => {
      const id = this.selecionado;
      this.close();
      if (this.onEscolher) this.onEscolher(id);
    };
  }
  onClose() {
    this.contentEl.empty();
  }
};
var ModuloModal = class extends Modal {
  constructor(app, curso, modulos, opcoes, aoEscolher, aoCriar) {
    super(app);
    this.curso = curso;
    this.modulos = modulos;
    this.opcoes = opcoes;
    this.aoEscolher = aoEscolher;
    this.aoCriar = aoCriar;
    this.selecionado = null;
  }
  onOpen() {
    const el = this.contentEl;
    el.createEl("h2", { text: "M\xF3dulo do curso" });
    el.createEl("p", {
      text: "Escolha um valor j\xE1 usado na propriedade M\xF3dulo, ou digite um novo.",
      cls: "lt-modal-desc"
    });
    const lista = el.createDiv({ cls: "lt-vis-list" });
    if (!this.opcoes.length) {
      lista.createEl("div", { text: "Nenhum m\xF3dulo encontrado no cofre.", cls: "lt-modal-desc" });
    }
    const noCurso = this.modulos.map((m) => m.nome);
    this.opcoes.forEach((nome) => {
      const linha = lista.createEl("label", { cls: "lt-vis-row" });
      const radio = linha.createEl("input", { type: "radio", attr: { name: "lt-modulo" } });
      radio.value = nome;
      radio.onchange = () => {
        this.selecionado = nome;
      };
      linha.createSpan({
        text: nome + (noCurso.indexOf(nome) > -1 ? "  (j\xE1 neste curso)" : "")
      });
    });
    el.createEl("label", { text: "Novo m\xF3dulo (opcional)", cls: "lt-modal-label" });
    this.novo = el.createEl("input", { type: "text" });
    this.novo.placeholder = "Deixe vazio para usar o m\xF3dulo selecionado";
    const row = el.createDiv({ cls: "lt-modal-actions" });
    row.createEl("button", { text: "Cancelar" }).onclick = () => this.close();
    row.createEl("button", { text: "Aplicar", cls: "mod-cta" }).onclick = () => {
      const nome = String(this.novo.value || "").trim();
      const escolhido = this.selecionado;
      this.close();
      if (nome) this.aoCriar(nome);
      else if (escolhido) this.aoEscolher(escolhido);
      else new Notice("Selecione um m\xF3dulo ou informe um novo.");
    };
  }
  onClose() {
    this.contentEl.empty();
  }
};
var ImagePickerModal = class extends FuzzySuggestModal {
  constructor(app, cb) {
    super(app);
    this.cb = cb;
  }
  getItems() {
    return this.app.vault.getFiles().filter((f) => /\.(png|jpe?g|gif|webp|svg|bmp)$/i.test(f.path));
  }
  getItemText(item) {
    return item.path;
  }
  renderSuggestion(match, el) {
    const arquivo = match && match.item ? match.item : match;
    const caminho = arquivo && arquivo.path || String(arquivo || "");
    el.addClass("lt-image-suggestion");
    const thumb = el.createEl("img", { cls: "lt-image-thumb" });
    try {
      thumb.src = this.app.vault.adapter.getResourcePath(caminho);
    } catch (e) {
      thumb.src = "";
    }
    el.createEl("span", { text: caminho, cls: "lt-image-path" });
  }
  onChooseItem(item) {
    if (this.cb) this.cb(item.path);
  }
};
var VisibilityModal = class extends Modal {
  constructor(app, data, onChange) {
    super(app);
    this.data = data;
    this.onChange = onChange;
  }
  onOpen() {
    const el = this.contentEl;
    el.createEl("h2", { text: "Escolher cursos vis\xEDveis" });
    el.createEl("p", {
      text: "Marque os cursos que devem aparecer no painel. Os desmarcados ficam ocultos.",
      cls: "lt-modal-desc"
    });
    el.createEl("label", { text: "Pasta das notas criadas pelo plugin", cls: "lt-modal-label" });
    this.pastaInput = el.createEl("input", { type: "text" });
    this.pastaInput.value = this.data.state.config.pastaNotas || "";
    el.createEl("p", {
      text: "Ao criar uma aula no plugin, uma nota \xE9 gerada nessa pasta a partir do template do cofre.",
      cls: "lt-modal-desc"
    });
    const list = el.createDiv({ cls: "lt-vis-list" });
    this.boxes = {};
    this.data.state.cursos.forEach((c) => {
      const label = list.createEl("label", { cls: "lt-vis-row" });
      const cb = label.createEl("input", { type: "checkbox" });
      cb.checked = c.visivel !== false;
      label.createSpan({ text: (c.categoria ? c.categoria + " \xB7 " : "") + c.nome });
      this.boxes[c.id] = cb;
    });
    const row = el.createDiv({ cls: "lt-modal-actions" });
    row.createEl("button", { text: "Cancelar" }).onclick = () => this.close();
    row.createEl("button", { text: "Aplicar", cls: "mod-cta" }).onclick = () => {
      const pasta = String(this.pastaInput.value || "").trim();
      if (pasta) this.data.state.config.pastaNotas = pasta.replace(/\\/g, "/").replace(/\/+$/, "");
      Object.keys(this.boxes).forEach((id) => this.data.setVisivel(id, this.boxes[id].checked));
      this.data.save();
      const visiveis = this.data.state.cursos.filter((c) => c.visivel !== false).length;
      new Notice(visiveis + " curso(s) vis\xEDveis no painel.");
      this.close();
      this.onChange();
    };
  }
  onClose() {
    this.contentEl.empty();
  }
};
var TeslaView = class extends ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
    this.route = { pagina: "inicio" };
    this._timer = null;
    this._tick = null;
  }
  getViewType() {
    return VIEW_TYPE;
  }
  getDisplayText() {
    return "Laborat\xF3rio de Tesla";
  }
  getIcon() {
    return "flask-conical";
  }
  async onOpen() {
    this.render();
  }
  async onClose() {
    if (this._tick) {
      clearInterval(this._tick);
      this._tick = null;
    }
    this._timer = null;
  }
  injectCss() {
    let s = document.getElementById(STYLE_ID);
    if (!s) {
      s = document.createElement("style");
      s.id = STYLE_ID;
      document.head.appendChild(s);
    }
    s.textContent = CSS;
    document.body.setAttribute("data-lt-theme", this.plugin.data.getTema());
  }
  render() {
    this.injectCss();
    const el = this.contentEl;
    el.empty();
    el.addClass("lt-view");
    ui.render(el, this.plugin.data, this.handlers(), this.route);
    if (this._timer) this._updateTimerLabel();
  }
  rerender() {
    this.render();
  }
  _updateTimerLabel() {
    if (!this._timer) return;
    const el = this.contentEl.querySelector('[data-act="tempo"][data-id="' + this._timer.aulaId + '"]');
    if (!el) return;
    const s = Math.floor((Date.now() - this._timer.inicio) / 1e3);
    el.textContent = "\u23F1 " + ui.fmtTempo(s);
  }
  ir(route) {
    this.route = route;
    this.rerender();
  }
  _abrirArquivo(path) {
    const app = this.plugin.app;
    let file = app.metadataCache.getFirstLinkpathDest(path, "") || app.vault.getAbstractFileByPath(path);
    if (!file) {
      const match = app.vault.getFiles().find((f) => f.path.endsWith("/" + path) || f.name === path);
      if (match) file = match;
    }
    if (!file) {
      new Notice("Arquivo do cofre n\xE3o encontrado: " + path);
      return false;
    }
    app.workspace.getLeaf(true).openFile(file);
    return true;
  }
  handlers() {
    const p = this.plugin;
    const view = this;
    const refresh = () => {
      p.data.save();
      view.rerender();
    };
    const form = (opts) => new FormModal(p.app, opts).open();
    return {
      getData: () => p.data,
      onVoltar: () => {
        if (view.route.pagina === "aula") {
          const a = p.data.findAula(view.route.aulaId);
          const m = a && p.data.findModulo(a.moduloId);
          view.ir({ pagina: "curso", cursoId: m ? m.cursoId : null });
        } else view.ir({ pagina: "inicio" });
      },
      onAbrirCurso: (cursoId) => view.ir({ pagina: "curso", cursoId }),
      onAbrirAula: (aulaId) => view.ir({ pagina: "aula", aulaId }),
      onGerenciar: () => new VisibilityModal(p.app, p.data, () => view.rerender()).open(),
      onTema: () => new TemaModal(p.app, p.data.getTema(), (id) => {
        p.data.setTema(id);
        document.body.setAttribute("data-lt-theme", id);
        refresh();
        const t = Themes.TEMAS.find((x) => x.id === id);
        new Notice("Tema: " + (t ? t.nome : id));
      }).open(),
      onExcluirCurso: (cursoId) => {
        const curso = p.data.findCurso(cursoId);
        if (!curso) return;
        new ConfirmModal(
          p.app,
          "Excluir curso",
          "Excluir \u201C" + curso.nome + "\u201D do plugin e apagar a nota do cofre? M\xF3dulos e aulas desse curso tamb\xE9m ser\xE3o removidos.",
          async () => {
            let apagada = false;
            if (curso.notaOrigem) {
              const arquivo = p.app.vault.getAbstractFileByPath(curso.notaOrigem);
              if (arquivo) {
                try {
                  await p.app.vault.delete(arquivo);
                  apagada = true;
                } catch (e) {
                }
              }
            }
            p.data.remover("curso", cursoId);
            await p.saveData(p.data.state);
            view.route = { pagina: "inicio" };
            refresh();
            new Notice("Curso exclu\xEDdo: " + curso.nome + (apagada ? " (nota do cofre apagada)" : ""));
          }
        ).open();
      },
      onSetBanner: (cursoId, preenchido) => {
        const curso = p.data.findCurso(cursoId);
        form({
          title: "Capa do curso",
          desc: "Use [[imagem.jpg]] do cofre, um caminho do vault ou uma URL externa.",
          fields: [{
            key: "banner",
            label: "Banner",
            value: preenchido || curso && curso.banner || "",
            placeholder: "[[Pasted image 20260823014457.png]]"
          }],
          extra: [{
            label: "\u{1F5BC} Escolher imagem",
            onClick: () => new OrigemImagemModal(
              p.app,
              () => new ImagePickerModal(p.app, (caminho) => {
                view.handlers().onSetBanner(cursoId, "[[" + caminho + "]]");
              }).open(),
              () => new ImagemExternaModal(p.app, async (valor) => {
                const url = await p._importarImagem(valor);
                view.handlers().onSetBanner(cursoId, url);
              }).open()
            ).open()
          }],
          onSubmit: async (v) => {
            const c = p.data.setBanner(cursoId, v.banner);
            if (!c) {
              new Notice("Curso n\xE3o encontrado.");
              return;
            }
            try {
              await p._atualizarBannerNotaCurso(cursoId);
            } catch (e) {
            }
            refresh();
            new Notice(c.bannerUrl ? "Capa do curso atualizada." : "Banner salvo (imagem n\xE3o encontrada).");
          }
        });
      },
      onSync: () => {
        const notas = p.app.vault.getMarkdownFiles().map((f) => ({
          path: f.path,
          mtime: f.stat && f.stat.mtime || 0,
          frontmatter: (p.app.metadataCache.getFileCache(f) || {}).frontmatter || {}
        }));
        const r = p.data.scanVault(notas);
        p.data.save();
        view.rerender();
        new Notice("Laborat\xF3rio de Tesla: " + r.aplicadas + " aulas sincronizadas das notas.");
      },
      onAddCurso: () => form({
        title: "Novo curso",
        desc: "O curso aparecer\xE1 na entrada e uma nota de curso ser\xE1 criada no cofre.",
        fields: [
          { key: "nome", label: "Nome do curso", placeholder: "Ex.: Matem\xE1tica do zero" },
          {
            key: "categoria",
            label: "Categoria de Estudos",
            type: "select",
            options: [""].concat(p._catalogo("Categoria de Estudos"))
          },
          { key: "categoriaOutra", label: "Outra categoria (digite para criar)" },
          { key: "descricao", label: "Descri\xE7\xE3o (opcional)" }
        ],
        onSubmit: async (v) => {
          if (!v.nome) {
            new Notice("Informe o nome do curso.");
            return;
          }
          const categoria = v.categoriaOutra || v.categoria || "";
          const c = p.data.addCurso(v.nome, v.descricao);
          if (!c) return;
          if (categoria) {
            c.categoria = categoria;
            p.data.save();
          }
          try {
            const caminho = await p._garantirNotaCurso(c);
            new Notice("Curso e nota criados: " + (caminho.path || caminho));
          } catch (e) {
            new Notice("Curso criado; a nota n\xE3o p\xF4de ser gerada: " + e.message);
          }
          refresh();
        }
      }),
      onAddModulo: (cursoId) => {
        const modulos = p.data.state.modulos.filter((m) => m.cursoId === cursoId);
        new ModuloModal(
          p.app,
          p.data.findCurso(cursoId),
          modulos,
          p._catalogo("M\xF3dulo"),
          (nome) => {
            let modulo = p.data.state.modulos.find((m) => m.cursoId === cursoId && m.nome === nome);
            if (modulo) p.data.save();
            else modulo = p.data.addModulo(cursoId, nome);
            if (!modulo) return;
            view.route = { pagina: "curso", cursoId, focoModulo: modulo.id };
            view.rerender();
            setTimeout(() => {
              const alvo = view.contentEl.querySelector('[data-modulo="' + modulo.id + '"]');
              if (alvo && alvo.scrollIntoView) alvo.scrollIntoView({ block: "center" });
            }, 80);
          },
          (nome) => {
            if (!p.data.addModulo(cursoId, nome)) new Notice("Curso n\xE3o encontrado.");
            refresh();
          }
        ).open();
      },
      onAddAula: (moduloId) => form({
        title: "Nova aula",
        desc: "Voc\xEA pode preencher os links agora ou depois em \u201C\uFF0B Material\u201D.",
        fields: [
          { key: "nome", label: "Nome da aula" },
          { key: "titulo", label: "T\xEDtulo do material (opcional)" },
          { key: "linkVideo", label: "Link da aula / v\xEDdeo (opcional)" },
          { key: "pdf", label: "Link do PDF (opcional)" },
          { key: "notaOrigem", label: "Nota do cofre (opcional)", placeholder: "caminho/Nota.md" }
        ],
        onSubmit: async (v) => {
          if (!v.nome) {
            new Notice("Informe o nome da aula.");
            return;
          }
          const a = p.data.addAula(moduloId, v.nome, v.linkVideo);
          if (a) {
            p.data.addMaterial(a.id, {
              linkVideo: v.linkVideo,
              titulo: v.titulo || v.nome,
              pdf: v.pdf,
              notaOrigem: v.notaOrigem
            });
          }
          if (a) {
            try {
              const caminho = await p._criarNotaAula(a.id);
              new Notice("Aula e nota criadas: " + caminho);
            } catch (e) {
              new Notice("Aula criada, mas a nota n\xE3o p\xF4de ser gerada: " + e.message);
            }
          }
          refresh();
        }
      }),
      onAddMaterial: (aulaId) => {
        const aula = p.data.findAula(aulaId);
        return form({
          title: "Adicionar material",
          desc: "Um t\xEDtulo s\xF3 para o material que voc\xEA adicionar; preencha o link desejado.",
          fields: [
            {
              key: "titulo",
              label: "T\xEDtulo",
              value: aula && aula.tituloVideo || aula && aula.nome || ""
            },
            { key: "linkVideo", label: "Link da aula / v\xEDdeo" },
            { key: "pdf", label: "Link do PDF" },
            { key: "notaOrigem", label: "Nota do cofre", placeholder: "caminho/Nota.md" }
          ],
          onSubmit: async (v) => {
            const a = p.data.addMaterial(aulaId, v);
            if (!a) {
              new Notice("Aula n\xE3o encontrada.");
              return;
            }
            try {
              const atualizada = await p._atualizarNotaAula(aulaId);
              new Notice(atualizada ? "Material salvo no plugin e na nota." : "Material salvo no plugin.");
            } catch (e) {
              new Notice("Material salvo no plugin; a nota n\xE3o p\xF4de ser atualizada.");
            }
            refresh();
          }
        });
      },
      onVista: async (id, vista) => {
        p.data.setVista(id, vista);
        try {
          await p._atualizarNotaAula(id);
        } catch (e) {
        }
        refresh();
      },
      onNota: (id, nota) => {
        p.data.setNota(id, nota);
        refresh();
      },
      onVideo: (url) => {
        if (/^https?:\/\//i.test(String(url || ""))) {
          window.open(url, "_blank", "noopener,noreferrer");
        } else {
          p._abrirLinkMaterial(url);
        }
      },
      onNotaVault: (path) => {
        view._abrirArquivo(path);
      },
      onPdf: (target) => {
        p._abrirLinkMaterial(target);
      },
      onEditarMaterial: (aulaId, tipoBruto, valorAntigo, indice) => {
        const a = p.data.findAula(aulaId);
        if (!a) return;
        const t = String(tipoBruto || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        const tituloAtual = p.data.tituloMaterial(a, t, valorAntigo, Number(indice));
        const campos = [
          { key: "titulo", label: "T\xEDtulo", value: tituloAtual },
          t === "pdf" ? { key: "pdf", label: "Link/arquivo do PDF", value: valorAntigo } : t === "video" ? { key: "linkVideo", label: "Link do v\xEDdeo", value: valorAntigo } : { key: "notaOrigem", label: "Nota do cofre", value: valorAntigo }
        ];
        form({
          title: "Editar material",
          desc: "Altere o t\xEDtulo e/ou o link; a nota do cofre \xE9 atualizada junto.",
          fields: campos,
          onSubmit: async (v) => {
            const novos = { titulo: v.titulo };
            if (t === "pdf") novos.pdf = v.pdf;
            else if (t === "video") novos.linkVideo = v.linkVideo;
            else novos.notaOrigem = v.notaOrigem;
            if (!p.data.atualizarMaterial(aulaId, t, valorAntigo, novos)) {
              new Notice("N\xE3o foi poss\xEDvel editar o material.");
              return;
            }
            try {
              await p._atualizarNotaAula(aulaId);
            } catch (e) {
            }
            refresh();
            new Notice("Material atualizado.");
          }
        });
      },
      onExcluirMaterial: async (aulaId, tipo, valor) => {
        const t = String(tipo || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        let a;
        if (t === "pdf" || t === "video") {
          a = p.data.removerMaterial(aulaId, t, valor);
          if (a) {
            try {
              await p._atualizarNotaAula(aulaId);
            } catch (e) {
            }
          }
        } else {
          a = p.data.esconderMaterial(aulaId, t, valor);
        }
        if (!a) {
          new Notice("Material n\xE3o encontrado.");
          return;
        }
        refresh();
        new Notice(t === "nota" ? "Atalho da nota removido da interface." : "Link removido do plugin e da nota \u2014 o arquivo do cofre continua l\xE1.");
      },
      onTempo: (aulaId) => {
        if (view._timer) {
          if (view._timer.aulaId === aulaId) {
            const seg = Math.round((Date.now() - view._timer.inicio) / 1e3);
            if (view._tick) {
              clearInterval(view._tick);
              view._tick = null;
            }
            view._timer = null;
            p.data.registrarTempo(aulaId, seg);
            view.rerender();
            new Notice("Tempo registrado: " + ui.fmtTempo(seg));
          } else {
            new Notice("H\xE1 um cron\xF4metro ativo em outra aula.");
          }
          return;
        }
        view._timer = { aulaId, inicio: Date.now() };
        view._tick = setInterval(() => view._updateTimerLabel(), 1e3);
        view._updateTimerLabel();
        new Notice("Cron\xF4metro iniciado. Clique de novo na mesma aula para parar.");
      },
      onAddCard: (aulaId) => new FlashcardModal(p.app, {
        importarImagem: (v) => p._importarImagem(v),
        onSubmit: (d) => {
          p.data.addFlashcard(aulaId, d.frente, d.verso, d);
          refresh();
          new Notice("Flashcard criado nesta aula.");
        }
      }).open(),
      onEditarCard: (id) => {
        const cartao = p.data.state.flashcards.find((x) => x.id === id);
        if (!cartao) return;
        new FlashcardModal(p.app, {
          card: cartao,
          importarImagem: (v) => p._importarImagem(v),
          onSubmit: (d) => {
            p.data.atualizarFlashcard(id, d);
            refresh();
            new Notice("Flashcard atualizado.");
          }
        }).open();
      },
      onReview: (id, acerto) => {
        p.data.revisarFlashcard(id, acerto);
        refresh();
        new Notice(acerto ? "Acerto registrado \u2014 n\xEDvel aumentou." : "Erro registrado \u2014 voltou ao n\xEDvel 0.");
      },
      onRemoverCard: (id) => {
        p.data.removerFlashcard(id);
        refresh();
        new Notice("Flashcard exclu\xEDdo.");
      }
    };
  }
};
module.exports = class LaboratorioTeslaPlugin extends Plugin {
  async _garantirPasta(caminho) {
    const partes = String(caminho || "").replace(/\\/g, "/").split("/").filter(Boolean);
    let atual = "";
    for (const parte of partes) {
      atual = atual ? atual + "/" + parte : parte;
      if (!this.app.vault.getAbstractFileByPath(atual)) {
        try {
          await this.app.vault.createFolder(atual);
        } catch (e) {
        }
      }
    }
  }
  _salvarExcluidos(lista) {
    const caminho = this.manifest.dir + "/excluidos.json";
    try {
      return this.app.vault.adapter.write(caminho, JSON.stringify(lista || []));
    } catch (e) {
      return Promise.resolve();
    }
  }
  async _carregarExcluidos() {
    const caminho = this.manifest.dir + "/excluidos.json";
    try {
      const texto = await this.app.vault.adapter.read(caminho);
      const lista = JSON.parse(texto);
      if (Array.isArray(lista)) this.data.state.config.cursosExcluidos = lista;
    } catch (e) {
    }
  }
  /* URL externa é usada direto; arquivo local vai para Mídias/Imagens. */
  async _importarImagem(valor) {
    const s = String(valor || "").trim();
    if (!s) return "";
    if (/^https?:\/\//i.test(s)) return s;
    const m = s.match(/^data:image\/([a-z0-9+.-]+);base64,(.*)$/i);
    if (!m) return s;
    let bin;
    try {
      bin = atob(m[2]);
    } catch (e) {
      return "";
    }
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const ext = m[1].toLowerCase() === "jpeg" ? "jpg" : m[1].toLowerCase();
    const pasta = "M\xEDdias/Imagens";
    await this._garantirPasta(pasta);
    const nome = "Externa " + Date.now() + "." + ext;
    const caminho = Note.caminhoUnico(
      pasta,
      nome,
      (p) => !!this.app.vault.getAbstractFileByPath(p)
    );
    const arquivo = await this.app.vault.createBinary(caminho, bytes.buffer);
    try {
      return this.app.vault.adapter.getResourcePath(arquivo.path);
    } catch (e) {
      return caminho;
    }
  }
  /* Abre links do cofre, inclusive wikilinks com #search= do PDF++ . */
  async _abrirLinkMaterial(target) {
    const bruto = String(target || "").trim();
    if (!bruto) return;
    if (/^https?:\/\//i.test(bruto)) {
      window.open(bruto, "_blank", "noopener,noreferrer");
      return;
    }
    let link = bruto;
    if (/^\[\[.*\]\]$/.test(link)) link = link.slice(2, -2);
    const ativo = this.app.workspace.getActiveFile && this.app.workspace.getActiveFile();
    try {
      await this.app.workspace.openLinkText(link, ativo ? ativo.path : "", true);
    } catch (e) {
      this._abrirArquivo(link.split("#")[0]);
    }
  }
  _resolverBanner(valor) {
    const raw = String(valor || "").trim().replace(/^\[\[|\]\]$/g, "").replace(/\.md$/i, "").trim();
    if (!raw) return "";
    if (/^https?:\/\//i.test(raw)) return raw;
    let arquivo = this.app.metadataCache.getFirstLinkpathDest(raw, "") || this.app.vault.getAbstractFileByPath(raw);
    if (!arquivo) {
      arquivo = this.app.vault.getFiles().find((f) => f.name === raw || f.path.endsWith("/" + raw) || f.path === raw);
    }
    if (!arquivo) return "";
    try {
      return this.app.vault.adapter.getResourcePath(arquivo.path);
    } catch (e) {
      return "";
    }
  }
  async _atualizarBannerNotaCurso(cursoId) {
    const c = this.data.findCurso(cursoId);
    if (!c) return false;
    const arquivo = await this._garantirNotaCurso(c);
    let texto = await this.app.vault.read(arquivo);
    texto = Note.atualizarFrontmatter(texto, { "banner": c.banner || "" });
    await this.app.vault.modify(arquivo, texto);
    return true;
  }
  /* Valores já usados em uma propriedade do cofre (opções reais de select). */
  _catalogo(chave) {
    const normalizar = chave === "Categoria de Estudos" ? core.normCategoria : core.normName;
    const vistos = /* @__PURE__ */ new Set();
    this.app.vault.getMarkdownFiles().forEach((f) => {
      const fm = (this.app.metadataCache.getFileCache(f) || {}).frontmatter || {};
      const bruto = fm[chave] || fm[chave.toLowerCase()];
      const lista = Array.isArray(bruto) ? bruto : [bruto];
      lista.forEach((v) => {
        const nome = normalizar(v);
        if (nome && !/^\[\[.*\]\]$/.test(nome)) vistos.add(nome);
      });
    });
    if (chave === "M\xF3dulo") {
      this.data.state.modulos.forEach((m) => {
        if (m.nome) vistos.add(m.nome);
      });
    } else {
      this.data.state.cursos.forEach((c) => {
        if (c.categoria) vistos.add(c.categoria);
      });
    }
    return Array.from(vistos).sort((a, b) => a.localeCompare(b, "pt-BR"));
  }
  async _templateCurso() {
    const caminho = "Templates/Cursos-Templates/Cursos/Novo Curso.md";
    const arquivo = this.app.vault.getAbstractFileByPath(caminho);
    if (arquivo) {
      try {
        return await this.app.vault.read(arquivo);
      } catch (e) {
      }
    }
    return Templates.TEMPLATE_CURSO;
  }
  async _garantirNotaCurso(curso) {
    let arquivo = curso.notaOrigem ? this.app.vault.getAbstractFileByPath(curso.notaOrigem) : null;
    if (!arquivo) {
      arquivo = this.app.vault.getMarkdownFiles().find((f) => f.basename === curso.nome);
      if (arquivo) {
        curso.notaOrigem = arquivo.path;
        this.data.save();
      }
    }
    if (!arquivo) {
      let texto = Note.atualizarFrontmatter(await this._templateCurso(), {
        "banner": curso.banner || "",
        "Categoria de Estudos": curso.categoria || ""
      });
      texto = texto.replace(/^Excluso:.*$/m, "Excluso:");
      texto = texto.replace("{{TITULO}}", curso.nome);
      const pasta = (this.data.state.config.pastasCursos || [])[0] || "Brain/Estudos/Cursos/Note Cursos";
      await this._garantirPasta(pasta);
      const destino = Note.caminhoUnico(
        pasta,
        Note.nomeArquivo(curso.nome),
        (p) => !!this.app.vault.getAbstractFileByPath(p)
      );
      arquivo = await this.app.vault.create(destino, texto);
      curso.notaOrigem = destino;
      this.data.save();
    }
    return arquivo;
  }
  async _templateNota() {
    const caminho = "Templates/Cursos-Templates/Tarefas Cursos/M\xF3dulo - 0.md";
    const arquivo = this.app.vault.getAbstractFileByPath(caminho);
    if (arquivo && typeof this.app.vault.read === "function") {
      try {
        return await this.app.vault.read(arquivo);
      } catch (e) {
      }
    }
    return Note.TEMPLATE_PADRAO;
  }
  async _criarNotaAula(aulaId) {
    const d = this.data;
    const a = d.findAula(aulaId);
    if (!a) return null;
    const modulo = d.findModulo(a.moduloId);
    const curso = modulo ? d.findCurso(modulo.cursoId) : null;
    const conteudo = Note.buildNote(await this._templateNota(), {
      nomeAula: a.nome,
      nomeCurso: curso ? curso.nome : "Curso sem nome",
      nomeModulo: modulo ? modulo.nome : "M\xF3dulo sem nome",
      categoria: curso ? curso.categoria || "" : "",
      banner: curso ? curso.banner || "" : "",
      linkVideo: a.linkVideo || "",
      pdfs: a.pdfs || [],
      vista: !!a.vista
    });
    const pasta = d.state.config.pastaNotas || "Brain/Estudos/Tarefas - Cursos/Note Tarefas - Cursos";
    await this._garantirPasta(pasta);
    const destino = Note.caminhoUnico(
      pasta,
      Note.nomeArquivo(a.nome),
      (p) => !!this.app.vault.getAbstractFileByPath(p)
    );
    await this.app.vault.create(destino, conteudo);
    d.vincularNota(a.id, destino);
    return destino;
  }
  async _atualizarNotaAula(aulaId) {
    const a = this.data.findAula(aulaId);
    if (!a || !a.notaOrigem) return false;
    const arquivo = this.app.vault.getAbstractFileByPath(a.notaOrigem);
    if (!arquivo) return false;
    let texto = await this.app.vault.read(arquivo);
    const patches = { "Feito": !!a.vista, "Link da Aula": a.linkVideo || "" };
    if (a.pdfs && a.pdfs.length) patches.pdfs = a.pdfs.map(Note.wikiPdf);
    texto = Note.atualizarFrontmatter(texto, patches);
    await this.app.vault.modify(arquivo, texto);
    return true;
  }
  async onload() {
    const self = this;
    this.data = new core.LabData({
      loadData: () => self.loadData(),
      saveData: (d) => self.saveData(d),
      dateString: () => {
        const d = /* @__PURE__ */ new Date();
        return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
      },
      resolveBanner: (v) => self._resolverBanner(v),
      persistirExcluidos: (lista) => self._salvarExcluidos(lista)
    });
    this.registerView(VIEW_TYPE, (leaf) => new TeslaView(leaf, this));
    this.addRibbonIcon("flask-conical", "Abrir Laborat\xF3rio de Tesla", () => this.activate());
    this.addCommand({
      id: "abrir-laboratorio-de-tesla",
      name: "Abrir Laborat\xF3rio de Tesla",
      callback: () => this.activate()
    });
    this.app.workspace.onLayoutReady(async () => {
      await this._carregarExcluidos();
      const notas = this.app.vault.getMarkdownFiles().map((f) => ({
        path: f.path,
        mtime: f.stat && f.stat.mtime || 0,
        frontmatter: (this.app.metadataCache.getFileCache(f) || {}).frontmatter || {}
      }));
      this.data.scanVault(notas);
      this.data.save();
    });
  }
  async activate() {
    const existing = this.app.workspace.getLeavesOfType(VIEW_TYPE);
    if (existing.length) {
      this.app.workspace.revealLeaf(existing[0]);
      return;
    }
    const leaf = this.app.workspace.getLeaf("tab");
    await leaf.setViewState({ type: VIEW_TYPE, active: true });
    this.app.workspace.revealLeaf(leaf);
  }
  onunload() {
    const s = document.getElementById(STYLE_ID);
    if (s) s.remove();
  }
};
