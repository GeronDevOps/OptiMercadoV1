import type { Scenario } from '../lib/scenarios/model'

export const exampleScenario: Scenario = {
  name: 'Semana de abastecimiento', budget: 1_650_000, capacity: 500, dummyCost: 0,
  method: 'northwest', productId: 'papa',
  products: [
    { id: 'papa', name: 'Papa criolla', price: 6100, cost: 3100, minimum: 60, capacityUse: 1 },
    { id: 'tomate', name: 'Tomate chonto', price: 4800, cost: 2800, minimum: 45, capacityUse: 1.15 },
  ],
  suppliers: [
    { id: 'sopo', name: 'Agro Sopó', distance: 38 },
    { id: 'cota', name: 'Huertas de Cota', distance: 27 },
    { id: 'subachoque', name: 'Finca Subachoque', distance: 49 },
  ],
  destinations: [
    { id: 'norte', name: 'Tienda Norte' }, { id: 'centro', name: 'Tienda Centro' }, { id: 'occidente', name: 'Tienda Occidente' },
  ],
  offers: [
    { id: 'pa-so', productId: 'papa', supplierId: 'sopo', price: 3100, capacity: 120, routes: [
      { destinationId: 'norte', rate: 780 }, { destinationId: 'centro', rate: 350 }, { destinationId: 'occidente', rate: 590 },
    ] },
    { id: 'pa-co', productId: 'papa', supplierId: 'cota', price: 3300, capacity: 105, routes: [
      { destinationId: 'norte', rate: 300 }, { destinationId: 'centro', rate: 720 }, { destinationId: 'occidente', rate: 410 },
    ] },
    { id: 'pa-su', productId: 'papa', supplierId: 'subachoque', price: 3200, capacity: 60, routes: [
      { destinationId: 'norte', rate: 620 }, { destinationId: 'centro', rate: 680 }, { destinationId: 'occidente', rate: 470 },
    ] },
    { id: 'to-co', productId: 'tomate', supplierId: 'cota', price: 2800, capacity: 80, routes: [
      { destinationId: 'norte', rate: 320 }, { destinationId: 'centro', rate: 570 }, { destinationId: 'occidente', rate: 410 },
    ] },
    { id: 'to-su', productId: 'tomate', supplierId: 'subachoque', price: 2900, capacity: 65, routes: [
      { destinationId: 'norte', rate: 610 }, { destinationId: 'centro', rate: 540 }, { destinationId: 'occidente', rate: 380 },
    ] },
  ],
  demands: [
    { id: 'pa-no', productId: 'papa', destinationId: 'norte', quantity: 100 },
    { id: 'pa-ce', productId: 'papa', destinationId: 'centro', quantity: 120 },
    { id: 'pa-oc', productId: 'papa', destinationId: 'occidente', quantity: 80 },
    { id: 'to-no', productId: 'tomate', destinationId: 'norte', quantity: 50 },
    { id: 'to-ce', productId: 'tomate', destinationId: 'centro', quantity: 55 },
    { id: 'to-oc', productId: 'tomate', destinationId: 'occidente', quantity: 30 },
  ],
}
export const emptyScenario: Scenario = {
  name: 'Escenario nuevo', budget: 0, capacity: 0, dummyCost: 0, method: 'northwest', productId: '',
  products: [], suppliers: [], destinations: [], offers: [], demands: [],
}
