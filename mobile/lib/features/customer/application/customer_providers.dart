import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:smart_delivery/core/network/api_client.dart';
import 'package:smart_delivery/features/customer/data/customer_models.dart';
import 'package:smart_delivery/features/customer/data/customer_repository.dart';

final customerRepositoryProvider = Provider<CustomerRepository>(
  (ref) => CustomerRepository(ref.watch(apiClientProvider)),
);

final categoriesProvider = FutureProvider<List<CategoryModel>>(
  (ref) => ref.watch(customerRepositoryProvider).categories(),
);

final restaurantsProvider = FutureProvider.family<List<RestaurantSummary>, RestaurantQuery>(
  (ref, query) => ref.watch(customerRepositoryProvider).restaurants(query),
);

final restaurantProvider = FutureProvider.family<RestaurantSummary, String>(
  (ref, id) => ref.watch(customerRepositoryProvider).restaurant(id),
);

final menuProvider = FutureProvider.family<List<MenuSectionModel>, String>(
  (ref, id) => ref.watch(customerRepositoryProvider).menu(id),
);

final addressesProvider = FutureProvider<List<AddressModel>>(
  (ref) => ref.watch(customerRepositoryProvider).addresses(),
);

final ordersProvider = FutureProvider<List<OrderSummary>>(
  (ref) => ref.watch(customerRepositoryProvider).orders(),
);

final orderProvider = FutureProvider.family<OrderDetails, String>(
  (ref, id) => ref.watch(customerRepositoryProvider).order(id),
);

final walletProvider = FutureProvider<WalletModel>(
  (ref) => ref.watch(customerRepositoryProvider).wallet(),
);