import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:smart_delivery/core/network/api_client.dart';
import 'package:smart_delivery/features/partner/data/partner_models.dart';
import 'package:smart_delivery/features/partner/data/partner_repository.dart';

final partnerRepositoryProvider = Provider<PartnerRepository>(
  (ref) => PartnerRepository(ref.watch(apiClientProvider)),
);

final myRestaurantsProvider = FutureProvider<List<OwnerRestaurant>>(
  (ref) => ref.watch(partnerRepositoryProvider).myRestaurants(),
);

final ownerOrdersProvider = FutureProvider<List<OwnerOrderSummary>>(
  (ref) => ref.watch(partnerRepositoryProvider).ownerOrders(),
);

final ownerOrderProvider = FutureProvider.family<OwnerOrderDetails, String>(
  (ref, id) => ref.watch(partnerRepositoryProvider).ownerOrder(id),
);

final ownerStatsProvider = FutureProvider<OwnerStats>(
  (ref) => ref.watch(partnerRepositoryProvider).stats(),
);

final ownerReviewsProvider = FutureProvider<List<ReviewItem>>(
  (ref) => ref.watch(partnerRepositoryProvider).reviews(),
);

final driverProfileProvider = FutureProvider<DriverProfileModel?>(
  (ref) => ref.watch(partnerRepositoryProvider).driverProfile(),
);

final availableOrdersProvider = FutureProvider<List<DriverOrder>>(
  (ref) => ref.watch(partnerRepositoryProvider).availableOrders(),
);

final currentDeliveryProvider = FutureProvider<DriverOrder?>(
  (ref) => ref.watch(partnerRepositoryProvider).currentDelivery(),
);

final earningsProvider = FutureProvider<EarningsModel>(
  (ref) => ref.watch(partnerRepositoryProvider).earnings(),
);

OwnerRestaurant? firstApproved(List<OwnerRestaurant> list) {
  for (final r in list) {
    if (r.approvalStatus == 'APPROVED') return r;
  }
  return null;
}