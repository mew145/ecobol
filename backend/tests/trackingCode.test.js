const { generarCodigoRastreo } = require('../src/utils/trackingCode');

describe('generarCodigoRastreo', () => {
  test('formato correcto: ECO-YYYYMMDD-NNNNN', () => {
    const codigo = generarCodigoRastreo();
    expect(codigo).toMatch(/^ECO-\d{8}-\d{5}$/);
  });

  test('contiene la fecha de hoy', () => {
    const hoy = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    expect(generarCodigoRastreo()).toContain(`ECO-${hoy}-`);
  });

  test('genera códigos distintos en llamadas sucesivas', () => {
    const codigos = new Set(Array.from({ length: 50 }, generarCodigoRastreo));
    expect(codigos.size).toBeGreaterThan(40);
  });
});
