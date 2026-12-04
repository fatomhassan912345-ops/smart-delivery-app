import 'package:smart_delivery/core/network/api_client.dart';
import 'package:smart_delivery/core/network/api_exception.dart';
import 'package:smart_delivery/features/customer/data/customer_models.dart';

typedef RestaurantQuery = ({String? categoryId, String search, String sort});

class CustomerRepository {
  CustomerRepository(this._api);

  final ApiClient _api;

  Future<T> _call<T>(Future<T> Function() fn) async {
    try {
      return await fn();
    } catch (e) {
      throw ApiException.from(e);
    }
  }

  Map<String, dynamic> _data(dynamic body) => (body as Map<String, dynamic>)['data'] as Map<String, dynamic>;
  List<dynamic> _list(dynamic body) => (body as Map<String, dynamic>)['data'] as List<dynamic>;

  Future<List<CategoryModel>> categories() => _call(() async {
        final res = await _api.dio.get<Map<String, dynamic>>('/categories');
        return _list(res.data).map((e) => CategoryModel.fromJson(e as Map<String, dynamic>)).toList();
      });

  Future<List<RestaurantSummary>> restaurants(RestaurantQuery q) => _call(() async {
        final res = await _api.dio.get<Map<String, dynamic>>(
          '/restaurants',
          queryParameters: {
            'sort': q.sort,
            'limit': 50,
            if (q.categoryId != null) 'categoryId': q.categoryId,
            if (q.search.isNotEmpty) 'search': q.search,
          },
        );
        final items = _data(res.data)['items'] as List<dynamic>;
        return items.map((e) => RestaurantSummary.fromJson(e as Map<String, dynamic>)).toList();
      });

  Future<RestaurantSummary> restaurant(String id) => _call(() async {
        final res = await _api.dio.get<Map<String, dynamic>>('/restaurants/$id');
        return RestaurantSummary.fromJson(_data(res.data));
      });

  Future<List<MenuSectionModel>> menu(String id) => _call(() async {
        final res = await _api.dio.get<Map<String, dynamic>>('/restaurants/$id/menu');
        return _list(res.data).map((e) => MenuSectionModel.fromJson(e as Map<String, dynamic>)).toList();
      });

  Future<List<AddressModel>> addresses() => _call(() async {
        final res = await _api.dio.get<Map<String, dynamic>>('/addresses');
        return _list(res.data).map((e) => AddressModel.fromJson(e as Map<String, dynamic>)).toList();
      });

  Future<AddressModel> addAddress({
    required String label,
    required String street,
    required double lat,
    required double lng,
    bool isDefault = false,
  }) =>
      _call(() async {
        final res = await _api.dio.post<Map<String, dynamic>>(
          '/addresses',
          data: {'label': label, 'street': street, 'lat': lat, 'lng': lng, 'isDefault': isDefault},
        );
        return AddressModel.fromJson(_data(res.data));
      });

  Future<double> validateCoupon({
    required String code,
    required String restaurantId,
    required double subtotal,
  }) =>
      _call(() async {
        final res = await _api.dio.post<Map<String, dynamic>>(
          '/coupons/validate',
          data: {'code': code, 'restaurantId': restaurantId, 'subtotal': subtotal},
        );
        return (_data(res.data)['discount'] as num).toDouble();
      });

  Future<String> createOrder({
    required String restaurantId,
    required String addressId,
    required String paymentMethod,
    required List<CartLine> lines,
    String? couponCode,
    String? notes,
  }) =>
      _call(() async {
        final res = await _api.dio.post<Map<String, dynamic>>(
          '/orders',
          data: {
            'restaurantId': restaurantId,
            'addressId': addressId,
            'paymentMethod': paymentMethod,
            'couponCode': ?couponCode,
            if (notes != null && notes.isNotEmpty) 'notes': notes,
            'items': [
              for (final l in lines)
                {
                  'menuItemId': l.item.id,
                  'quantity': l.quantity,
                  'extraIds': l.extras.map((e) => e.id).toList(),
                },
            ],
          },
        );
        return _data(res.data)['id'] as String;
      });

  Future<List<OrderSummary>> orders() => _call(() async {
        final res = await _api.dio.get<Map<String, dynamic>>('/orders', queryParameters: {'limit': 50});
        final items = _data(res.data)['items'] as List<dynamic>;
        return items.map((e) => OrderSummary.fromJson(e as Map<String, dynamic>)).toList();
      });

  Future<OrderDetails> order(String id) => _call(() async {
        final res = await _api.dio.get<Map<String, dynamic>>('/orders/$id');
        return OrderDetails.fromJson(_data(res.data));
      });

  Future<void> cancelOrder(String id) => _call(() async {
        await _api.dio.post<Map<String, dynamic>>('/orders/$id/cancel');
      });

  Future<void> review(
    String orderId, {
    required int restaurantRating,
    int? driverRating,
    String? comment,
  }) =>
      _call(() async {
        await _api.dio.post<Map<String, dynamic>>(
          '/orders/$orderId/review',
          data: {
            'restaurantRating': restaurantRating,
            'driverRating': ?driverRating,
            if (comment != null && comment.isNotEmpty) 'comment': comment,
          },
        );
      });

  Future<WalletModel> wallet() => _call(() async {
        final res = await _api.dio.get<Map<String, dynamic>>('/wallet');
        return WalletModel.fromJson(_data(res.data));
      });

  Future<WalletModel> topup(double amount) => _call(() async {
        final res = await _api.dio.post<Map<String, dynamic>>('/wallet/topup', data: {'amount': amount});
        return WalletModel.fromJson(_data(res.data));
      });

  Future<WalletModel> redeemPoints(int points) => _call(() async {
        final res = await _api.dio.post<Map<String, dynamic>>('/wallet/redeem-points', data: {'points': points});
        return WalletModel.fromJson(_data(res.data));
      });
}