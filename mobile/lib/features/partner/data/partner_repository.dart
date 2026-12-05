import 'package:smart_delivery/core/network/api_client.dart';
import 'package:smart_delivery/core/network/api_exception.dart';
import 'package:smart_delivery/features/customer/data/customer_models.dart';
import 'package:smart_delivery/features/partner/data/partner_models.dart';

class PartnerRepository {
  PartnerRepository(this._api);

  final ApiClient _api;

  Future<T> _call<T>(Future<T> Function() fn) async {
    try {
      return await fn();
    } catch (e) {
      throw ApiException.from(e);
    }
  }

  dynamic _data(dynamic body) => (body as Map<String, dynamic>)['data'];

  // ---------------------------------------------------------- Restaurant
  Future<List<OwnerRestaurant>> myRestaurants() => _call(() async {
        final res = await _api.dio.get<Map<String, dynamic>>('/restaurant/restaurants');
        return (_data(res.data) as List).map((e) => OwnerRestaurant.fromJson(e as Map<String, dynamic>)).toList();
      });

  Future<void> applyRestaurant({
    required String categoryId,
    required String name,
    required double deliveryFee,
    String? description,
  }) =>
      _call(() async {
        await _api.dio.post<Map<String, dynamic>>(
          '/restaurant/apply',
          data: {
            'categoryId': categoryId,
            'name': name,
            if (description != null && description.isNotEmpty) 'description': description,
            // Map pin selection is added later; a default Alexandria location is used for now
            'lat': 31.2001,
            'lng': 29.9187,
            'deliveryFee': deliveryFee,
          },
        );
      });

  Future<void> setOpen(String restaurantId, bool isOpen) => _call(() async {
        await _api.dio.patch<Map<String, dynamic>>('/restaurant/restaurants/$restaurantId/open', data: {'isOpen': isOpen});
      });

  Future<List<OwnerOrderSummary>> ownerOrders() => _call(() async {
        final res = await _api.dio.get<Map<String, dynamic>>('/restaurant/orders', queryParameters: {'limit': 50});
        final items = (_data(res.data) as Map<String, dynamic>)['items'] as List;
        return items.map((e) => OwnerOrderSummary.fromJson(e as Map<String, dynamic>)).toList();
      });

  Future<OwnerOrderDetails> ownerOrder(String id) => _call(() async {
        final res = await _api.dio.get<Map<String, dynamic>>('/restaurant/orders/$id');
        return OwnerOrderDetails.fromJson(_data(res.data) as Map<String, dynamic>);
      });

  Future<void> updateOrderStatus(String id, String status) => _call(() async {
        await _api.dio.patch<Map<String, dynamic>>('/restaurant/orders/$id/status', data: {'status': status});
      });

  Future<OwnerStats> stats() => _call(() async {
        final res = await _api.dio.get<Map<String, dynamic>>('/restaurant/stats');
        return OwnerStats.fromJson(_data(res.data) as Map<String, dynamic>);
      });

  Future<List<ReviewItem>> reviews() => _call(() async {
        final res = await _api.dio.get<Map<String, dynamic>>('/restaurant/reviews', queryParameters: {'limit': 20});
        final items = (_data(res.data) as Map<String, dynamic>)['items'] as List;
        return items.map((e) => ReviewItem.fromJson(e as Map<String, dynamic>)).toList();
      });

  // ---------------------------------------------------------------- Menu
  Future<void> createSection(String restaurantId, String name) => _call(() async {
        await _api.dio.post<Map<String, dynamic>>('/restaurant/restaurants/$restaurantId/menu/sections', data: {'name': name});
      });

  Future<void> createItem({
    required String sectionId,
    required String name,
    required double price,
    required List<Map<String, dynamic>> extras,
    String? description,
  }) =>
      _call(() async {
        await _api.dio.post<Map<String, dynamic>>(
          '/restaurant/menu/items',
          data: {
            'sectionId': sectionId,
            'name': name,
            if (description != null && description.isNotEmpty) 'description': description,
            'price': price,
            'extras': extras,
          },
        );
      });

  Future<void> updateItem(String id, Map<String, dynamic> data) => _call(() async {
        await _api.dio.patch<Map<String, dynamic>>('/restaurant/menu/items/$id', data: data);
      });

  // Returns true if the item was only hidden (because old orders use it)
  Future<bool> deleteItem(String id) => _call(() async {
        final res = await _api.dio.delete<Map<String, dynamic>>('/restaurant/menu/items/$id');
        return ((_data(res.data) as Map<String, dynamic>)['archived'] as bool?) ?? false;
      });

  // -------------------------------------------------------------- Wallet
  Future<WalletModel> withdraw(double amount) => _call(() async {
        final res = await _api.dio.post<Map<String, dynamic>>('/wallet/withdraw', data: {'amount': amount});
        return WalletModel.fromJson(_data(res.data) as Map<String, dynamic>);
      });

  // -------------------------------------------------------------- Driver
  Future<DriverProfileModel?> driverProfile() async {
    try {
      final res = await _api.dio.get<Map<String, dynamic>>('/driver/me');
      return DriverProfileModel.fromJson(_data(res.data) as Map<String, dynamic>);
    } catch (e) {
      final error = ApiException.from(e);
      if (error.code == 'NO_DRIVER_PROFILE') return null;
      throw error;
    }
  }

  Future<void> applyDriver({
    required String vehicleType,
    required String plateNumber,
    required String licenseNumber,
    required String nationalId,
  }) =>
      _call(() async {
        await _api.dio.post<Map<String, dynamic>>(
          '/driver/apply',
          data: {
            'vehicleType': vehicleType,
            'plateNumber': plateNumber,
            'licenseUrl': licenseNumber,
            'nationalIdUrl': nationalId,
          },
        );
      });

  Future<void> setOnline(bool online) => _call(() async {
        await _api.dio.patch<Map<String, dynamic>>('/driver/availability', data: {'isOnline': online});
      });

  Future<List<DriverOrder>> availableOrders() => _call(() async {
        final res = await _api.dio.get<Map<String, dynamic>>('/driver/orders/available');
        return (_data(res.data) as List).map((e) => DriverOrder.fromJson(e as Map<String, dynamic>)).toList();
      });

  Future<DriverOrder?> currentDelivery() => _call(() async {
        final res = await _api.dio.get<Map<String, dynamic>>('/driver/orders/current');
        final data = _data(res.data);
        return data == null ? null : DriverOrder.fromJson(data as Map<String, dynamic>);
      });

  Future<void> acceptOrder(String id) => _call(() async {
        await _api.dio.post<Map<String, dynamic>>('/driver/orders/$id/accept');
      });

  Future<void> driverStatus(String id, String status) => _call(() async {
        await _api.dio.patch<Map<String, dynamic>>('/driver/orders/$id/status', data: {'status': status});
      });

  Future<EarningsModel> earnings() => _call(() async {
        final res = await _api.dio.get<Map<String, dynamic>>('/driver/earnings');
        return EarningsModel.fromJson(_data(res.data) as Map<String, dynamic>);
      });
}