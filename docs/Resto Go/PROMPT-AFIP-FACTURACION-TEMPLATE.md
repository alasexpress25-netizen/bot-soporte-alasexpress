# Prompt para IA: Implementar Facturación Electrónica AFIP con Test de Homologación (Supabase + React + Node.js)

Copiá todo este texto y pegalo en tu asistente de IA para que implemente el mismo sistema de facturación AFIP en otra app.

---

## PROMPT PARA IA:

Necesito que implementes un sistema completo de Facturación Electrónica AFIP en mi app. La app tiene un backend en Node.js/TypeScript (Express) y un frontend React. Usa Supabase como base de datos. El sistema debe permitir configurar AFIP paso a paso y ejecutar un **test de homologación** antes de activar la facturación real.

---

## ARQUITECTURA GENERAL

El sistema tiene 3 capas:

1. **Base de datos** (Supabase/PostgreSQL): tablas `afip_config` y `afip_invoices`
2. **Backend** (Express + TypeScript): servicio `AfipService` que se comunica con AFIP vía SDK
3. **Frontend** (React): wizard de configuración `AdminAfipSetup` con 5 pasos

### Dependencia principal del SDK

```bash
# En el backend (carpeta del servidor)
npm install ts-afip-ws node-forge
```

> `ts-afip-ws` (o `@afipsdk/afip.js`) se conecta directamente a los servidores de AFIP (wsaa.afip.gov.ar / servicios1.afip.gov.ar). No hay intermediarios ni API keys de terceros. **AFIP es gratis.**

---

## PARTE 1: BASE DE DATOS (Supabase SQL Editor)

Ejecutar este SQL en Supabase → SQL Editor:

```sql
-- =====================
-- 1. TABLA: afip_config
-- Configuración AFIP por restaurante/negocio
-- =====================
CREATE TABLE IF NOT EXISTS afip_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL UNIQUE REFERENCES restaurants(id) ON DELETE CASCADE,
  cuit TEXT NOT NULL,
  razon_social TEXT NOT NULL,
  nombre_fantasia TEXT,
  condicion_iva TEXT CHECK (condicion_iva IN ('responsable_inscripto', 'monotributo', 'exento')) DEFAULT 'monotributo',
  domicilio_fiscal TEXT,
  inicio_actividades DATE,
  ingresos_brutos TEXT,
  punto_venta INTEGER DEFAULT 1,
  tipo_comprobante_default INTEGER DEFAULT 6,
  cert_content TEXT,          -- Certificado en base64
  key_content TEXT,           -- Clave privada en base64
  cert_filename TEXT,
  key_filename TEXT,
  cert_uploaded_at TIMESTAMPTZ,
  cert_expiry_date DATE,
  facturacion_enabled BOOLEAN DEFAULT false,
  facturacion_auto BOOLEAN DEFAULT true,
  environment TEXT CHECK (environment IN ('homologacion', 'produccion')) DEFAULT 'homologacion',
  setup_step INTEGER DEFAULT 0,   -- 0=fiscal, 1=cert, 2=pto_vta, 3=test, 4=production
  last_invoice_date TIMESTAMPTZ,
  last_invoice_number INTEGER,
  total_invoices_issued INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================
-- 2. TABLA: afip_invoices
-- Facturas emitidas (historial)
-- =====================
CREATE TABLE IF NOT EXISTS afip_invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES restaurants(id),
  delivery_order_id UUID,     -- Referencia opcional a pedido delivery
  order_id UUID,              -- Referencia opcional a pedido de salón
  payment_id UUID,            -- Referencia opcional a pago
  cae TEXT NOT NULL,          -- Código de Autorización Electrónica
  cae_vto DATE NOT NULL,     -- Vencimiento del CAE
  cbte_tipo INTEGER NOT NULL, -- Tipo comprobante (1=A, 6=B, 11=C)
  cbte_nro INTEGER NOT NULL,  -- Número de comprobante
  punto_venta INTEGER NOT NULL,
  doc_tipo INTEGER DEFAULT 99,  -- 80=CUIT, 96=DNI, 99=Consumidor Final
  doc_nro TEXT DEFAULT '0',
  cliente_nombre TEXT,
  imp_total DECIMAL(12,2) NOT NULL,
  imp_neto DECIMAL(12,2) NOT NULL,
  imp_iva DECIMAL(12,2) DEFAULT 0,
  imp_tributos DECIMAL(12,2) DEFAULT 0,
  iva_detalle JSONB,
  items JSONB,                -- Detalle de ítems facturados
  status TEXT CHECK (status IN ('approved', 'rejected', 'error')) DEFAULT 'approved',
  afip_response JSONB,       -- Respuesta cruda de AFIP
  error_message TEXT,
  qr_data TEXT,              -- URL del QR de AFIP
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================
-- 3. ÍNDICES
-- =====================
CREATE INDEX IF NOT EXISTS idx_afip_config_restaurant ON afip_config(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_afip_invoices_restaurant ON afip_invoices(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_afip_invoices_created ON afip_invoices(created_at);
CREATE INDEX IF NOT EXISTS idx_afip_invoices_payment ON afip_invoices(payment_id);

-- =====================
-- 4. RLS POLICIES
-- =====================
ALTER TABLE afip_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE afip_invoices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owners_manage_afip_config" ON afip_config
  FOR ALL USING (
    restaurant_id IN (SELECT id FROM restaurants WHERE owner_id = auth.uid())
  );

CREATE POLICY "owners_manage_afip_invoices" ON afip_invoices
  FOR ALL USING (
    restaurant_id IN (SELECT id FROM restaurants WHERE owner_id = auth.uid())
  );
```

---

## PARTE 2: BACKEND — AfipService (TypeScript)

### Crear `src/server/services/afipService.ts`

Este es el servicio principal. Maneja:
- Conexión con AFIP vía certificado digital
- Detección automática de entorno (homologación vs producción) desde el certificado
- Generación de facturas (A, B, C según condición IVA)
- Test de homologación
- Historial de facturas

```typescript
import Afip from 'ts-afip-ws';
import { getSupabase } from '../config/supabase'; // Tu cliente Supabase del backend
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import * as forge from 'node-forge';

// ==========================================
// DETECCIÓN AUTOMÁTICA DE ENTORNO
// ==========================================
// El certificado de AFIP tiene un issuer diferente según sea
// de producción o homologación. Esto evita errores de "cms.cert.untrusted".
function detectCertEnvironment(pemContent: string): 'produccion' | 'homologacion' {
  try {
    const cert = forge.pki.certificateFromPem(pemContent);
    const issuer = cert.issuer;
    const issuerCN = issuer.getField('CN')?.value || '';
    const issuerO = issuer.getField('O')?.value || '';

    // Producción: Issuer CN=Computadores, O=AFIP
    if (issuerO.toLowerCase().includes('afip') || issuerCN.toLowerCase().includes('computadores')) {
      return 'produccion';
    }
    // Homologación: Issuer con wsaahomo o AC Testing
    return 'homologacion';
  } catch (err) {
    console.error('[AFIP] No se pudo parsear certificado, usando homologacion:', err);
    return 'homologacion';
  }
}

// ==========================================
// CONSTANTES
// ==========================================
const CBTE_TIPO = {
  FACTURA_A: 1,    // Resp. Inscripto → Resp. Inscripto (CUIT)
  FACTURA_B: 6,    // Resp. Inscripto → Consumidor Final / Otros
  FACTURA_C: 11,   // Monotributo / Exento → Cualquiera
};

const DOC_TIPO = {
  CUIT: 80,
  DNI: 96,
  CONSUMIDOR_FINAL: 99,
};

// ==========================================
// INTERFACES
// ==========================================
interface AfipConfig {
  id: string;
  restaurant_id: string;
  cuit: string;
  razon_social: string;
  nombre_fantasia: string | null;
  condicion_iva: string;
  domicilio_fiscal: string;
  inicio_actividades: string;
  ingresos_brutos: string | null;
  punto_venta: number;
  tipo_comprobante_default: number;
  cert_content: string | null;
  key_content: string | null;
  cert_filename: string | null;
  key_filename: string | null;
  facturacion_enabled: boolean;
  facturacion_auto: boolean;
  environment: string;
  setup_step: number;
  last_invoice_date: string | null;
  last_invoice_number: number | null;
  total_invoices_issued: number;
}

interface InvoiceData {
  total: number;
  items?: any[];
  docTipo?: number;      // 80=CUIT, 96=DNI, 99=Consumidor Final
  docNro?: string;
  clienteNombre?: string;
  orderId?: string;
  deliveryOrderId?: string;
  paymentId?: string;
}

interface InvoiceResult {
  success: boolean;
  invoiceId?: string;
  cae?: string;
  caeVto?: string;
  cbteNro?: number;
  ptoVta?: number;
  cbteType?: number;
  qrData?: string;
  error?: string;
}

// ==========================================
// CLASE PRINCIPAL
// ==========================================
class AfipService {
  private afipInstances: Map<string, Afip> = new Map();
  private tempDir: string;

  constructor() {
    this.tempDir = path.join(os.tmpdir(), 'afip-certs');
    if (!fs.existsSync(this.tempDir)) {
      fs.mkdirSync(this.tempDir, { recursive: true });
    }
  }

  /**
   * Crear instancia del SDK AFIP para un restaurante.
   * Lee cert y key de la BD, los decodifica de base64,
   * los escribe como archivos temporales y crea la instancia.
   */
  async getAfipInstance(restaurantId: string): Promise<Afip> {
    const supabase = getSupabase();

    const { data: config, error } = await supabase
      .from('afip_config')
      .select('*')
      .eq('restaurant_id', restaurantId)
      .single();

    if (error || !config) {
      throw new Error('Configuración AFIP no encontrada');
    }

    if (!config.cert_content || !config.key_content) {
      throw new Error('Certificado y clave privada no configurados');
    }

    // Crear archivos temporales para cert y key
    const certFilename = `${restaurantId}_cert.crt`;
    const keyFilename = `${restaurantId}_key.key`;
    const certPath = path.join(this.tempDir, certFilename);
    const keyPath = path.join(this.tempDir, keyFilename);

    // Decodificar de base64
    let certContent = Buffer.from(config.cert_content, 'base64').toString('utf8');
    let keyContent = Buffer.from(config.key_content, 'base64').toString('utf8');

    // Si no empieza con PEM header, es formato DER → convertir a PEM
    if (!certContent.trimStart().startsWith('-----BEGIN')) {
      const derBuffer = Buffer.from(config.cert_content, 'base64');
      const b64Cert = derBuffer.toString('base64');
      certContent = `-----BEGIN CERTIFICATE-----\n${b64Cert.match(/.{1,64}/g)?.join('\n')}\n-----END CERTIFICATE-----\n`;
    }
    if (!keyContent.trimStart().startsWith('-----BEGIN')) {
      const derBuffer = Buffer.from(config.key_content, 'base64');
      const b64Key = derBuffer.toString('base64');
      keyContent = `-----BEGIN RSA PRIVATE KEY-----\n${b64Key.match(/.{1,64}/g)?.join('\n')}\n-----END RSA PRIVATE KEY-----\n`;
    }

    fs.writeFileSync(certPath, certContent, 'utf8');
    fs.writeFileSync(keyPath, keyContent, 'utf8');

    // Auto-detectar entorno desde el certificado
    const detectedEnv = detectCertEnvironment(certContent);
    const isProduction = detectedEnv === 'produccion';

    // Actualizar config si no coincide
    if (config.environment !== detectedEnv) {
      await this.saveConfig(restaurantId, { environment: detectedEnv } as any);
    }

    const afip = new Afip({
      CUIT: parseInt(config.cuit.replace(/-/g, '')),
      cert: certFilename,
      key: keyFilename,
      res_folder: this.tempDir + '/',
      ta_folder: this.tempDir + '/',
      production: isProduction,
    });

    this.afipInstances.set(restaurantId, afip);
    return afip;
  }

  // ==========================================
  // CRUD DE CONFIGURACIÓN
  // ==========================================

  async getConfig(restaurantId: string): Promise<AfipConfig | null> {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from('afip_config')
      .select('*')
      .eq('restaurant_id', restaurantId)
      .single();

    if (error && error.code !== 'PGRST116') {
      throw new Error(`Error obteniendo config AFIP: ${error.message}`);
    }
    return data || null;
  }

  async saveConfig(restaurantId: string, configData: Partial<AfipConfig>): Promise<AfipConfig> {
    const supabase = getSupabase();
    const existing = await this.getConfig(restaurantId);

    let data, error;
    if (existing) {
      const result = await supabase
        .from('afip_config')
        .update(configData)
        .eq('restaurant_id', restaurantId)
        .select()
        .single();
      data = result.data;
      error = result.error;
    } else {
      const result = await supabase
        .from('afip_config')
        .insert({ restaurant_id: restaurantId, ...configData })
        .select()
        .single();
      data = result.data;
      error = result.error;
    }

    if (error) throw new Error(`Error guardando config AFIP: ${error.message}`);
    this.afipInstances.delete(restaurantId);
    return data;
  }

  // ==========================================
  // UPLOAD DE CERTIFICADO Y CLAVE
  // ==========================================

  /**
   * Subir certificado — rechaza CSR (CERTIFICATE REQUEST).
   * Acepta PEM y DER. Auto-detecta entorno.
   */
  async uploadCert(restaurantId: string, content: string, filename: string): Promise<void> {
    const decoded = Buffer.from(content, 'base64').toString('utf8');
    let normalizedContent = content;

    // RECHAZAR archivos CSR
    if (decoded.includes('CERTIFICATE REQUEST') || decoded.includes('NEW CERTIFICATE REQUEST')) {
      throw new Error(
        'El archivo es una SOLICITUD de certificado (CSR), no un certificado firmado. ' +
        'Subí el CSR a AFIP → Administración de Certificados Digitales, ' +
        'esperá que lo firmen, descargá el .crt firmado y subilo acá.'
      );
    }

    // Convertir DER a PEM si es necesario
    if (!decoded.trimStart().startsWith('-----BEGIN')) {
      const derBuffer = Buffer.from(content, 'base64');
      const b64Cert = derBuffer.toString('base64');
      const pemCert = `-----BEGIN CERTIFICATE-----\n${b64Cert.match(/.{1,64}/g)?.join('\n')}\n-----END CERTIFICATE-----\n`;
      normalizedContent = Buffer.from(pemCert).toString('base64');
    }

    // Auto-detectar entorno
    const decodedPem = Buffer.from(normalizedContent, 'base64').toString('utf8');
    const detectedEnv = detectCertEnvironment(decodedPem);

    await this.saveConfig(restaurantId, {
      cert_content: normalizedContent,
      cert_filename: filename,
      cert_uploaded_at: new Date().toISOString(),
      environment: detectedEnv,
    } as any);

    this.afipInstances.delete(restaurantId);
  }

  async uploadKey(restaurantId: string, content: string, filename: string): Promise<void> {
    await this.saveConfig(restaurantId, {
      key_content: content,
      key_filename: filename,
    } as any);
    this.afipInstances.delete(restaurantId);
  }

  // ==========================================
  // DETERMINAR TIPO DE COMPROBANTE
  // ==========================================

  /**
   * La lógica es:
   * - Responsable Inscripto + cliente CUIT → Factura A (tipo 1)
   * - Responsable Inscripto + otro            → Factura B (tipo 6)
   * - Monotributo o Exento                    → Factura C (tipo 11)
   */
  private determineCbteTipo(condicionIva: string, docTipo: number): number {
    if (condicionIva === 'responsable_inscripto') {
      return docTipo === DOC_TIPO.CUIT ? CBTE_TIPO.FACTURA_A : CBTE_TIPO.FACTURA_B;
    }
    return CBTE_TIPO.FACTURA_C;
  }

  // ==========================================
  // GENERAR FACTURA
  // ==========================================

  /**
   * Genera una factura electrónica en AFIP.
   * @param options.isTest - si es true, permite facturar aunque facturacion_enabled sea false
   */
  async generarFactura(
    restaurantId: string,
    data: InvoiceData,
    options?: { isTest?: boolean }
  ): Promise<InvoiceResult> {
    const supabase = getSupabase();

    try {
      // 1. Leer configuración AFIP
      const config = await this.getConfig(restaurantId);
      if (!config) {
        return { success: false, error: 'Configuración AFIP no encontrada' };
      }

      // Solo bloquear si NO es test Y la facturación no está habilitada en producción
      if (!options?.isTest && !config.facturacion_enabled && config.environment === 'produccion') {
        return { success: false, error: 'Facturación no está habilitada' };
      }

      // 2. Obtener instancia AFIP
      const afip = await this.getAfipInstance(restaurantId);

      // 3. Determinar tipo de comprobante
      const docTipo = data.docTipo || DOC_TIPO.CONSUMIDOR_FINAL;
      const docNro = data.docNro || '0';
      const cbteTipo = this.determineCbteTipo(config.condicion_iva, docTipo);

      // 4. Calcular IVA
      const total = Math.round(data.total * 100) / 100;
      let impNeto: number;
      let impIva: number;
      let ivaDetalle: any = null;

      if (config.condicion_iva === 'responsable_inscripto') {
        // Resp. Inscripto: desglosar IVA 21%
        impNeto = Math.round((total / 1.21) * 100) / 100;
        impIva = Math.round((total - impNeto) * 100) / 100;
        ivaDetalle = [{ Id: 5, BaseImp: impNeto, Importe: impIva }]; // 5 = 21%
      } else {
        // Monotributo / Exento: no desglosa IVA
        impNeto = total;
        impIva = 0;
      }

      // 5. Obtener último número de comprobante
      const lastVoucher = await afip.ElectronicBilling.getLastVoucher(config.punto_venta, cbteTipo);
      const cbteNro = lastVoucher + 1;

      // 6. Armar voucher
      const today = new Date();
      const fechaStr = today.toISOString().split('T')[0].replace(/-/g, '');

      const voucherData: any = {
        CantReg: 1,
        PtoVta: config.punto_venta,
        CbteTipo: cbteTipo,
        Concepto: 1,   // 1 = Productos
        DocTipo: docTipo,
        DocNro: docTipo === DOC_TIPO.CONSUMIDOR_FINAL ? 0 : parseInt(docNro),
        CbteDesde: cbteNro,
        CbteHasta: cbteNro,
        CbteFch: fechaStr,
        ImpTotal: total,
        ImpTotConc: 0,
        ImpNeto: impNeto,
        ImpOpEx: 0,
        ImpIVA: impIva,
        ImpTrib: 0,
        MonId: 'PES',
        MonCotiz: 1,
      };

      if (ivaDetalle) {
        voucherData.Iva = ivaDetalle;
      }

      // 7. Enviar a AFIP
      const afipResponse = await (afip.ElectronicBilling as any).createNextVoucher(voucherData);

      // 8. Extraer CAE
      const cae = afipResponse.CAE;
      const rawCaeVto = afipResponse.CAEFchVto;
      const caeVtoStr = String(rawCaeVto);
      const caeVto = caeVtoStr.includes('-')
        ? caeVtoStr
        : `${caeVtoStr.substring(0, 4)}-${caeVtoStr.substring(4, 6)}-${caeVtoStr.substring(6, 8)}`;

      if (!cae) {
        // AFIP rechazó la factura
        const errorMsg = afipResponse.Observaciones
          ? afipResponse.Observaciones.map((o: any) => o.Msg).join('; ')
          : 'AFIP rechazó la factura sin detalle';

        // Guardar factura rechazada
        await supabase.from('afip_invoices').insert({
          restaurant_id: restaurantId,
          cae: '',
          cae_vto: today.toISOString().split('T')[0],
          cbte_tipo: cbteTipo,
          cbte_nro: cbteNro,
          punto_venta: config.punto_venta,
          doc_tipo: docTipo,
          doc_nro: docNro,
          imp_total: total,
          imp_neto: impNeto,
          imp_iva: impIva,
          status: 'rejected',
          afip_response: afipResponse,
          error_message: errorMsg,
        });

        return { success: false, error: errorMsg };
      }

      // 9. Generar QR de AFIP
      const qrData = this.generateQRData({
        ver: 1,
        fecha: today.toISOString().split('T')[0],
        cuit: parseInt(config.cuit.replace(/-/g, '')),
        ptoVta: config.punto_venta,
        tipoCmp: cbteTipo,
        nroCmp: cbteNro,
        importe: total,
        moneda: 'PES',
        ctz: 1,
        tipoDocRec: docTipo,
        nroDocRec: docTipo === DOC_TIPO.CONSUMIDOR_FINAL ? 0 : parseInt(docNro),
        tipoCodAut: 'E',
        codAut: parseInt(cae),
      });

      // 10. Guardar factura aprobada en BD
      const { data: invoice, error: insertError } = await supabase
        .from('afip_invoices')
        .insert({
          restaurant_id: restaurantId,
          delivery_order_id: data.deliveryOrderId || null,
          order_id: data.orderId || null,
          payment_id: data.paymentId || null,
          cae,
          cae_vto: caeVto,
          cbte_tipo: cbteTipo,
          cbte_nro: cbteNro,
          punto_venta: config.punto_venta,
          doc_tipo: docTipo,
          doc_nro: docNro,
          cliente_nombre: data.clienteNombre || null,
          imp_total: total,
          imp_neto: impNeto,
          imp_iva: impIva,
          items: data.items && data.items.length > 0 ? data.items : null,
          status: 'approved',
          afip_response: afipResponse,
          qr_data: qrData,
        })
        .select()
        .single();

      // 11. Actualizar contadores
      await supabase
        .from('afip_config')
        .update({
          last_invoice_date: new Date().toISOString(),
          last_invoice_number: cbteNro,
          total_invoices_issued: (config.total_invoices_issued || 0) + 1,
        })
        .eq('restaurant_id', restaurantId);

      return {
        success: true,
        invoiceId: invoice?.id,
        cae,
        caeVto,
        cbteNro,
        ptoVta: config.punto_venta,
        cbteType: cbteTipo,
        qrData,
      };

    } catch (error: any) {
      console.error('Error generando factura AFIP:', error);
      return {
        success: false,
        error: error.message || 'Error desconocido al generar factura',
      };
    }
  }

  // ==========================================
  // TEST DE HOMOLOGACIÓN (LO MÁS IMPORTANTE)
  // ==========================================

  /**
   * Genera una factura de prueba de $1 como "Consumidor Final"
   * para verificar que la configuración está correcta.
   * 
   * LÓGICA:
   * 1. Lee la config del restaurante
   * 2. Usa el entorno REAL detectado del certificado (NO fuerza homologación)
   *    - Un cert de producción SOLO funciona contra servidores de producción
   *    - Un cert de homologación SOLO funciona contra servidores de homologación
   * 3. Llama a generarFactura() con isTest=true para bypass de facturacion_enabled
   * 4. Genera una factura de $1, docTipo 99 (consumidor final), docNro '0'
   * 5. Si es exitosa, actualiza setup_step a 4
   * 6. Retorna el resultado con CAE, cbteNro, etc.
   */
  async testHomologacion(restaurantId: string): Promise<InvoiceResult> {
    const supabase = getSupabase();

    const config = await this.getConfig(restaurantId);
    if (!config) {
      return { success: false, error: 'Configuración AFIP no encontrada' };
    }

    console.log(`[AFIP] Test usando entorno: ${config.environment}`);

    try {
      // Limpiar instancia cacheada para asegurar conexión fresca
      this.afipInstances.delete(restaurantId);

      const result = await this.generarFactura(restaurantId, {
        total: 1,                              // $1 de prueba
        docTipo: DOC_TIPO.CONSUMIDOR_FINAL,    // 99
        docNro: '0',
        clienteNombre: 'TEST FACTURACION',
      }, { isTest: true });                     // Bypass de facturacion_enabled

      // Actualizar paso si el test pasó
      if (result.success) {
        await supabase
          .from('afip_config')
          .update({ setup_step: 4 })
          .eq('restaurant_id', restaurantId);
      }

      return result;
    } finally {
      // Siempre limpiar instancia cacheada después del test
      this.afipInstances.delete(restaurantId);
    }
  }

  // ==========================================
  // UTILIDADES
  // ==========================================

  async getLastVoucher(restaurantId: string, cbteTipo?: number): Promise<number> {
    const config = await this.getConfig(restaurantId);
    if (!config) throw new Error('Config no encontrada');
    const afip = await this.getAfipInstance(restaurantId);
    const tipo = cbteTipo || config.tipo_comprobante_default || CBTE_TIPO.FACTURA_C;
    return await afip.ElectronicBilling.getLastVoucher(config.punto_venta, tipo);
  }

  async getInvoiceHistory(restaurantId: string, limit = 20, offset = 0) {
    const supabase = getSupabase();
    const { data, error, count } = await supabase
      .from('afip_invoices')
      .select('*', { count: 'exact' })
      .eq('restaurant_id', restaurantId)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) throw new Error(`Error obteniendo historial: ${error.message}`);
    return { invoices: data || [], total: count || 0 };
  }

  async getInvoiceById(invoiceId: string) {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from('afip_invoices')
      .select('*')
      .eq('id', invoiceId)
      .single();

    if (error) throw new Error(`Error obteniendo factura: ${error.message}`);
    return data;
  }

  async getStatus(restaurantId: string) {
    const config = await this.getConfig(restaurantId);
    if (!config) {
      return { facturacionEnabled: false, setupStep: 0, totalInvoices: 0, lastInvoice: null, environment: 'homologacion' };
    }
    return {
      facturacionEnabled: config.facturacion_enabled,
      facturacionAuto: config.facturacion_auto ?? true,
      setupStep: config.setup_step,
      totalInvoices: config.total_invoices_issued,
      lastInvoice: config.last_invoice_date,
      lastInvoiceNumber: config.last_invoice_number,
      environment: config.environment,
      condicionIva: config.condicion_iva,
      puntoVenta: config.punto_venta,
    };
  }

  private generateQRData(data: any): string {
    const jsonStr = JSON.stringify(data);
    const base64 = Buffer.from(jsonStr).toString('base64');
    return `https://www.afip.gob.ar/fe/qr/?p=${base64}`;
  }
}

const afipService = new AfipService();
export default afipService;
export { AfipService, CBTE_TIPO, DOC_TIPO };
```

---

## PARTE 3: BACKEND — Rutas Express

### Crear `src/server/routes/afipRoutes.ts`

```typescript
import { Router, Request, Response } from 'express';
import afipService from '../services/afipService';
import * as forge from 'node-forge';

const router = Router();

// ==========================================
// GET /api/afip/:restaurantId/config
// Obtener configuración (sin enviar cert/key al frontend)
// ==========================================
router.get('/api/afip/:restaurantId/config', async (req: Request, res: Response) => {
  try {
    const { restaurantId } = req.params;
    const config = await afipService.getConfig(restaurantId);

    if (!config) {
      return res.json({ success: true, config: null });
    }

    const { cert_content, key_content, ...safeConfig } = config;
    res.json({
      success: true,
      config: {
        ...safeConfig,
        has_cert: !!cert_content,
        has_key: !!key_content,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==========================================
// POST /api/afip/:restaurantId/config
// Guardar/actualizar configuración
// ==========================================
router.post('/api/afip/:restaurantId/config', async (req: Request, res: Response) => {
  try {
    const { restaurantId } = req.params;
    const configData = req.body;
    delete configData.cert_content;
    delete configData.key_content;

    const config = await afipService.saveConfig(restaurantId, configData);
    const { cert_content, key_content, ...safeConfig } = config;
    res.json({
      success: true,
      config: { ...safeConfig, has_cert: !!cert_content, has_key: !!key_content },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==========================================
// POST /api/afip/:restaurantId/generate-csr
// Generar CSR + clave privada (sin necesidad de OpenSSL)
// ==========================================
router.post('/api/afip/:restaurantId/generate-csr', async (req: Request, res: Response) => {
  try {
    const { restaurantId } = req.params;
    const config = await afipService.getConfig(restaurantId);
    if (!config) {
      return res.status(400).json({ success: false, error: 'Primero guardá los datos fiscales (Paso 1)' });
    }

    const { cuit, razon_social } = config;
    if (!cuit || !razon_social) {
      return res.status(400).json({ success: false, error: 'CUIT y Razón Social requeridos' });
    }

    // Generar par de claves RSA 2048 bits (JavaScript puro, sin openssl)
    const keys = forge.pki.rsa.generateKeyPair(2048);

    // Crear CSR con campos requeridos por AFIP
    const csr = forge.pki.createCertificationRequest();
    csr.publicKey = keys.publicKey;
    csr.setSubject([
      { name: 'countryName', value: 'AR' },
      { name: 'organizationName', value: razon_social },
      { name: 'commonName', value: 'restogomax' }, // Cambiá al nombre de tu app
      { name: 'serialNumber', value: `CUIT ${cuit}` },
    ]);
    csr.sign(keys.privateKey);

    const keyPem = forge.pki.privateKeyToPem(keys.privateKey);
    const csrPem = forge.pki.certificationRequestToPem(csr);

    // Guardar clave privada automáticamente en BD
    const keyBase64 = Buffer.from(keyPem).toString('base64');
    await afipService.uploadKey(restaurantId, keyBase64, 'private.key');

    res.json({
      success: true,
      csr: csrPem,
      message: 'Clave privada generada y guardada. Descargá el CSR y subilo a AFIP.',
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: `Error generando certificado: ${error.message}` });
  }
});

// ==========================================
// POST /api/afip/:restaurantId/upload-cert
// Subir certificado firmado por AFIP
// ==========================================
router.post('/api/afip/:restaurantId/upload-cert', async (req: Request, res: Response) => {
  try {
    const { restaurantId } = req.params;
    const { content, filename } = req.body;
    if (!content || !filename) {
      return res.status(400).json({ success: false, error: 'content y filename requeridos' });
    }
    await afipService.uploadCert(restaurantId, content, filename);
    res.json({ success: true, message: 'Certificado subido correctamente' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==========================================
// POST /api/afip/:restaurantId/upload-key
// Subir clave privada
// ==========================================
router.post('/api/afip/:restaurantId/upload-key', async (req: Request, res: Response) => {
  try {
    const { restaurantId } = req.params;
    const { content, filename } = req.body;
    if (!content || !filename) {
      return res.status(400).json({ success: false, error: 'content y filename requeridos' });
    }
    await afipService.uploadKey(restaurantId, content, filename);
    res.json({ success: true, message: 'Clave privada subida correctamente' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==========================================
// POST /api/afip/:restaurantId/test
// ★ EJECUTAR TEST DE HOMOLOGACIÓN ★
// Genera una factura de $1 para verificar todo
// ==========================================
router.post('/api/afip/:restaurantId/test', async (req: Request, res: Response) => {
  try {
    const { restaurantId } = req.params;
    const result = await afipService.testHomologacion(restaurantId);
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==========================================
// POST /api/afip/:restaurantId/invoice
// Generar factura real
// ==========================================
router.post('/api/afip/:restaurantId/invoice', async (req: Request, res: Response) => {
  try {
    const { restaurantId } = req.params;
    const { total, items, docTipo, docNro, clienteNombre, orderId, deliveryOrderId, paymentId } = req.body;

    if (!total || total <= 0) {
      return res.status(400).json({ success: false, error: 'total debe ser mayor a 0' });
    }

    const result = await afipService.generarFactura(restaurantId, {
      total, items,
      docTipo: docTipo || 99,
      docNro: docNro || '0',
      clienteNombre, orderId, deliveryOrderId, paymentId,
    });

    res.json(result);
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==========================================
// GET /api/afip/:restaurantId/invoices
// Historial de facturas
// ==========================================
router.get('/api/afip/:restaurantId/invoices', async (req: Request, res: Response) => {
  try {
    const { restaurantId } = req.params;
    const limit = parseInt(req.query.limit as string) || 20;
    const offset = parseInt(req.query.offset as string) || 0;
    const result = await afipService.getInvoiceHistory(restaurantId, limit, offset);
    res.json({ success: true, ...result });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==========================================
// GET /api/afip/:restaurantId/invoices/:id
// Detalle de una factura
// ==========================================
router.get('/api/afip/:restaurantId/invoices/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const invoice = await afipService.getInvoiceById(id);
    res.json({ success: true, invoice });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==========================================
// GET /api/afip/:restaurantId/status
// Resumen de estado AFIP
// ==========================================
router.get('/api/afip/:restaurantId/status', async (req: Request, res: Response) => {
  try {
    const { restaurantId } = req.params;
    const status = await afipService.getStatus(restaurantId);
    res.json({ success: true, ...status });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
```

**Registrar las rutas en tu server principal:**
```typescript
import afipRoutes from './routes/afipRoutes';
app.use(afipRoutes);
```

---

## PARTE 4: FRONTEND — Componente AdminAfipSetup (React)

### Crear `src/components/AdminAfipSetup.jsx`

El componente es un **wizard de 5 pasos**:

| Paso | Nombre | Descripción |
|------|--------|-------------|
| 0 | **Datos Fiscales** | CUIT, razón social, condición IVA, domicilio, etc. |
| 1 | **Certificado Digital** | Generar CSR, subir a AFIP, subir certificado firmado |
| 2 | **Punto de Venta** | Configurar nro de punto de venta (tipo "Web Services") |
| 3 | **Test Homologación** | ★ Generar factura de prueba de $1 ★ |
| 4 | **Producción** | Activar/desactivar facturación real |

### Paso 4 — Test de Homologación (el más importante)

```jsx
const API_BASE = 'https://TU-BACKEND.up.railway.app'; // URL de tu backend

// Variables de estado
const [testing, setTesting] = useState(false);
const [testResult, setTestResult] = useState(null);

// Función que ejecuta el test
const runTest = async () => {
  setTesting(true);
  setTestResult(null);
  try {
    const res = await fetch(`${API_BASE}/api/afip/${restaurant.id}/test`, { method: 'POST' });
    const data = await res.json();
    setTestResult(data);
    if (data.success) {
      toast({ title: 'Test exitoso', description: `CAE: ${data.cae}` });
    } else {
      toast({ variant: 'destructive', title: 'Test falló', description: data.error });
    }
  } catch (err) {
    setTestResult({ success: false, error: err.message });
    toast({ variant: 'destructive', title: 'Test falló', description: err.message });
  }
  setTesting(false);
};
```

### JSX del Paso 4 — Test de Homologación

```jsx
{/* STEP 4: Test Homologación — solo visible si estamos en step 3 y no está activada */}
{currentStep === 3 && !config?.facturacion_enabled && (
  <div className="space-y-4">
    <h3 className="font-bold text-lg text-slate-900 flex items-center gap-2">
      <FlaskConical className="w-5 h-5 text-blue-600" />
      Test de Homologación
    </h3>
    <p className="text-slate-600 text-sm">
      Vamos a generar una factura de prueba de $1 en el entorno de testing de AFIP 
      para verificar que todo está correctamente configurado.
    </p>

    {/* Botón para ejecutar el test */}
    <Button
      onClick={runTest}
      disabled={testing}
      size="lg"
      className="bg-amber-500 hover:bg-amber-600 text-white gap-2"
    >
      {testing ? <RefreshCw className="w-5 h-5 animate-spin" /> : <FlaskConical className="w-5 h-5" />}
      🧪 Ejecutar Test de Homologación
    </Button>

    {/* Resultado del test */}
    {testResult && (
      <div className={`rounded-xl p-4 ${
        testResult.success 
          ? 'bg-green-50 border border-green-200' 
          : 'bg-red-50 border border-red-200'
      }`}>
        {testResult.success ? (
          <div className="space-y-1">
            <p className="font-bold text-green-700">✅ Test exitoso</p>
            <p className="text-sm text-green-600">CAE: {testResult.cae}</p>
            <p className="text-sm text-green-600">Comprobante Nro: {testResult.cbteNro}</p>
            <p className="text-sm text-green-600">Punto de Venta: {testResult.ptoVta}</p>
          </div>
        ) : (
          <div className="space-y-1">
            <p className="font-bold text-red-700">❌ Test falló</p>
            <p className="text-sm text-red-600">{testResult.error}</p>
            <p className="text-xs text-red-500 mt-2">
              Verificá que el certificado esté asociado al servicio WSFE en AFIP.
            </p>
          </div>
        )}
      </div>
    )}

    {/* Botón continuar (solo si test pasó) */}
    {testResult?.success && (
      <Button onClick={async () => {
        try {
          await fetch(`${API_BASE}/api/afip/${restaurant.id}/config`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ setup_step: 4 }),
          });
        } catch (_) {}
        setCurrentStep(4);
      }} className="bg-green-600 hover:bg-green-700 text-white gap-2">
        <ChevronRight className="w-4 h-4" />
        Continuar a Producción
      </Button>
    )}
  </div>
)}
```

---

## FLUJO COMPLETO DEL TEST DE HOMOLOGACIÓN

```
FRONTEND                              BACKEND                                 AFIP
─────────                             ───────                                 ────
1. Click "🧪 Test"
   │
   ├─ POST /api/afip/{id}/test ──────► testHomologacion()
   │                                    │
   │                                    ├─ getConfig(restaurantId)
   │                                    │   → lee afip_config de Supabase
   │                                    │
   │                                    ├─ afipInstances.delete()  // limpiar cache
   │                                    │
   │                                    ├─ generarFactura(restaurantId, {
   │                                    │     total: 1,
   │                                    │     docTipo: 99,        // consumidor final
   │                                    │     docNro: '0',
   │                                    │     clienteNombre: 'TEST FACTURACION'
   │                                    │   }, { isTest: true })
   │                                    │   │
   │                                    │   ├─ getAfipInstance()
   │                                    │   │   ├─ Lee cert/key de BD
   │                                    │   │   ├─ Decodifica base64
   │                                    │   │   ├─ Escribe archivos temp en /tmp
   │                                    │   │   ├─ detectCertEnvironment() → auto-detecta
   │                                    │   │   └─ new Afip({...production: bool})
   │                                    │   │
   │                                    │   ├─ determineCbteTipo()
   │                                    │   │   → monotributo=C, resp.inscripto=A/B, exento=C
   │                                    │   │
   │                                    │   ├─ getLastVoucher() ──────────────────► AFIP WSFE
   │                                    │   │                    ◄─── último nro ──
   │                                    │   │   cbteNro = lastVoucher + 1
   │                                    │   │
   │                                    │   ├─ createNextVoucher() ───────────────► AFIP WSFE
   │                                    │   │                    ◄─── CAE + response ──
   │                                    │   │
   │                                    │   ├─ INSERT afip_invoices (status='approved')
   │                                    │   └─ UPDATE afip_config (contadores)
   │                                    │
   │                                    ├─ Si exitoso: UPDATE setup_step = 4
   │                                    └─ afipInstances.delete()  // limpiar cache
   │
   ◄── { success, cae, cbteNro, ptoVta }
   │
   ├─ Muestra resultado verde/rojo
   └─ Si exitoso → habilita "Continuar a Producción"
```

---

## PREREQUISITOS EN AFIP (que el usuario debe hacer antes del test)

### 1. Obtener CUIT y Clave Fiscal (nivel 3+)
- Ir a [afip.gob.ar](https://www.afip.gob.ar) → Login → Clave Fiscal

### 2. Habilitar servicios
- Portal de AFIP → "Administrador de Relaciones de Clave Fiscal"
- Habilitar el servicio **"Facturación Electrónica"** (WSFE)

### 3. Crear Certificado Digital
- Portal de AFIP → "Administración de Certificados Digitales"
- Subir el CSR generado por la app (o generarlo manualmente)
- Descargar el certificado firmado (.crt)

### 4. Crear Punto de Venta
- Portal de AFIP → "ABM Puntos de Venta"
- Dar de alta un punto de venta tipo **"Web Services"**
- **IMPORTANTE:** El tipo debe ser "Web Services", NO "RCEL" ni "CAEA"
- Anotar el número asignado

---

## ERRORES COMUNES DEL TEST Y SOLUCIONES

| Error | Causa | Solución |
|-------|-------|----------|
| `cms.cert.untrusted` | El SDK está usando homologación pero el cert es de producción (o viceversa) | La app auto-detecta el entorno del cert. Si persiste, verificar que el cert sea el correcto. |
| `Configuración AFIP no encontrada` | No se completaron los pasos 1-3 | Completar datos fiscales, subir certificado y configurar punto de venta primero |
| `Certificado y clave privada no configurados` | Falta subir cert o key | Subir ambos archivos en el Paso 2 |
| `Punto de venta no encontrado` | Pto de venta no dado de alta en AFIP | Ir a AFIP → ABM Puntos de Venta → Crear con tipo "Web Services" |
| `No se puede obtener el último comprobante` | El cert no tiene asociado el servicio WSFE | En AFIP → Administración de Certificados → Asociar al servicio "Facturación Electrónica (WSFE)" |
| `El comprobante no cumple alguna condición` | Datos faltantes o inconsistentes en el voucher | Revisar que condición IVA, CUIT, y punto de venta coincidan con lo registrado en AFIP |
| `Token de autorización vencido` | El token WSAA expiró | Se renueva automáticamente, reintentar |

---

## DETECCIÓN DE ENTORNO — CLAVE PARA QUE EL TEST FUNCIONE

El error más común es `cms.cert.untrusted`. Esto pasa cuando:
- Usás un certificado de **producción** contra servidores de **homologación**
- O un certificado de **homologación** contra servidores de **producción**

La app resuelve esto automáticamente con `detectCertEnvironment()`:

```typescript
function detectCertEnvironment(pemContent: string): 'produccion' | 'homologacion' {
  const cert = forge.pki.certificateFromPem(pemContent);
  const issuerO = cert.issuer.getField('O')?.value || '';
  const issuerCN = cert.issuer.getField('CN')?.value || '';

  // Producción: O=AFIP, CN=Computadores
  if (issuerO.toLowerCase().includes('afip') || issuerCN.toLowerCase().includes('computadores')) {
    return 'produccion';
  }
  return 'homologacion';
}
```

> **NUNCA forzar homologación manualmente.** Si el certificado es de producción, el test se ejecuta contra producción (genera un comprobante REAL de $1).

---

## PASO 5: ACTIVAR PRODUCCIÓN (después del test exitoso)

```jsx
// Toggle producción/desactivar
const toggleProduction = async (enable) => {
  setSaving(true);
  try {
    const res = await fetch(`${API_BASE}/api/afip/${restaurant.id}/config`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        facturacion_enabled: enable,
        setup_step: enable ? 5 : currentStep,
      }),
    });
    const data = await res.json();
    if (data.success) {
      setConfig(data.config);
      if (enable) setCurrentStep(5);
      toast({ title: enable ? 'Facturación activada' : 'Facturación pausada' });
    }
  } catch (err) {
    toast({ variant: 'destructive', title: 'Error', description: err.message });
  }
  setSaving(false);
};
```

---

## RESUMEN — ORDEN DE IMPLEMENTACIÓN

1. ✅ Crear tablas SQL (`afip_config`, `afip_invoices`) + RLS
2. ✅ Instalar `ts-afip-ws` y `node-forge` en backend
3. ✅ Crear `afipService.ts` con `detectCertEnvironment()`, `generarFactura()`, `testHomologacion()`
4. ✅ Crear `afipRoutes.ts` con endpoints REST
5. ✅ Registrar rutas en el server Express
6. ✅ Crear componente `AdminAfipSetup.jsx` con wizard de 5 pasos
7. ✅ El usuario completa pasos 1-3 (datos fiscales, cert, pto venta)
8. ✅ El usuario ejecuta test de homologación (paso 4) → factura de $1
9. ✅ Si test pasa → activa producción (paso 5)
10. ✅ Facturación automática o manual según configuración

---

**Reemplazá `restaurants` con el nombre de tu tabla de negocios/organizaciones si es diferente, y `API_BASE` con la URL de tu backend.**
