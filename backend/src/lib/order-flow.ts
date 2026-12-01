export type OrderStatusValue =
  | 'PENDING'
  | 'ACCEPTED'
  | 'PREPARING'
  | 'READY'
  | 'PICKED_UP'
  | 'ON_THE_WAY'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'REJECTED';

type Transitions = Partial<Record<OrderStatusValue, OrderStatusValue[]>>;

// What the restaurant is allowed to do
export const restaurantTransitions: Transitions = {
  PENDING: ['ACCEPTED', 'REJECTED'],
  ACCEPTED: ['PREPARING'],
  PREPARING: ['READY'],
};

// What the driver is allowed to do
export const driverTransitions: Transitions = {
  READY: ['PICKED_UP'],
  PICKED_UP: ['ON_THE_WAY'],
  ON_THE_WAY: ['DELIVERED'],
};