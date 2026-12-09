import 'package:smart_delivery/core/network/api_client.dart';
import 'package:smart_delivery/core/network/api_exception.dart';
import 'package:smart_delivery/features/admin/data/admin_models.dart';

typedef AdminUsersQuery = ({String? role, String search});

class AdminRepository {
  AdminRepository(this._api);

  final ApiClient _api;

  Future<T> _call<T>(Future<T> Function() fn) async {
    try {
      return await fn();
    } catch (e) {
      throw ApiException.from(e);
    }
  }

  dynamic _data(dynamic body) => (body as Map<String, dynamic>)['data'];

  Future<AdminStats> stats() => _call(() async {
        final res = await _api.dio.get<Map<String, dynamic>>('/admin/stats');
        return AdminStats.fromJson(_data(res.data) as Map<String, dynamic>);
      });

  Future<List<AdminOrderRow>> recentOrders() => _call(() async {
        final res = await _api.dio.get<Map<String, dynamic>>('/admin/orders', queryParameters: {'limit': 6});
        final items = (_data(res.data) as Map<String, dynamic>)['items'] as List;
        return items.map((e) => AdminOrderRow.fromJson(e as Map<String, dynamic>)).toList();
      });

  Future<List<AdminUser>> users(AdminUsersQuery q) => _call(() async {
        final res = await _api.dio.get<Map<String, dynamic>>(
          '/admin/users',
          queryParameters: {
            'limit': 50,
            if (q.role != null) 'role': q.role,
            if (q.search.isNotEmpty) 'search': q.search,
          },
        );
        final items = (_data(res.data) as Map<String, dynamic>)['items'] as List;
        return items.map((e) => AdminUser.fromJson(e as Map<String, dynamic>)).toList();
      });

  Future<void> setUserActive(String id, bool active) => _call(() async {
        await _api.dio.patch<Map<String, dynamic>>('/admin/users/$id/status', data: {'isActive': active});
      });

  Future<List<PendingRestaurant>> pendingRestaurants() => _call(() async {
        final res = await _api.dio.get<Map<String, dynamic>>(
          '/admin/applications',
          queryParameters: {'type': 'restaurant', 'status': 'PENDING'},
        );
        return (_data(res.data) as List).map((e) => PendingRestaurant.fromJson(e as Map<String, dynamic>)).toList();
      });

  Future<List<PendingDriver>> pendingDrivers() => _call(() async {
        final res = await _api.dio.get<Map<String, dynamic>>(
          '/admin/applications',
          queryParameters: {'type': 'driver', 'status': 'PENDING'},
        );
        return (_data(res.data) as List).map((e) => PendingDriver.fromJson(e as Map<String, dynamic>)).toList();
      });

  Future<void> decide(String type, String id, String status) => _call(() async {
        await _api.dio.patch<Map<String, dynamic>>('/admin/applications/$type/$id', data: {'status': status});
      });

  Future<void> createCategory(String nameAr, String nameEn) => _call(() async {
        await _api.dio.post<Map<String, dynamic>>('/admin/categories', data: {'nameAr': nameAr, 'nameEn': nameEn});
      });

  Future<void> deleteCategory(String id) => _call(() async {
        await _api.dio.delete<Map<String, dynamic>>('/admin/categories/$id');
      });

  Future<List<CouponModel>> coupons() => _call(() async {
        final res = await _api.dio.get<Map<String, dynamic>>('/admin/coupons');
        return (_data(res.data) as List).map((e) => CouponModel.fromJson(e as Map<String, dynamic>)).toList();
      });

  Future<void> createCoupon({
    required String code,
    required String discountType,
    required double discountValue,
    required double minOrder,
  }) =>
      _call(() async {
        await _api.dio.post<Map<String, dynamic>>(
          '/admin/coupons',
          data: {
            'code': code,
            'discountType': discountType,
            'discountValue': discountValue,
            'minOrder': minOrder,
          },
        );
      });

  Future<void> setCouponActive(String id, bool active) => _call(() async {
        await _api.dio.patch<Map<String, dynamic>>('/admin/coupons/$id', data: {'isActive': active});
      });

  Future<List<TicketModel>> tickets() => _call(() async {
        final res = await _api.dio.get<Map<String, dynamic>>('/admin/tickets', queryParameters: {'limit': 50});
        final items = (_data(res.data) as Map<String, dynamic>)['items'] as List;
        return items.map((e) => TicketModel.fromJson(e as Map<String, dynamic>)).toList();
      });

  Future<void> setTicketStatus(String id, String status) => _call(() async {
        await _api.dio.patch<Map<String, dynamic>>('/admin/tickets/$id', data: {'status': status});
      });
}