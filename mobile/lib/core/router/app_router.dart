import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:smart_delivery/features/auth/domain/register_data.dart';
import 'package:smart_delivery/features/auth/presentation/auth_controller.dart';
import 'package:smart_delivery/features/auth/presentation/login_screen.dart';
import 'package:smart_delivery/features/auth/presentation/otp_screen.dart';
import 'package:smart_delivery/features/auth/presentation/register_screen.dart';
import 'package:smart_delivery/features/customer/presentation/cart_screen.dart';
import 'package:smart_delivery/features/customer/presentation/checkout_screen.dart';
import 'package:smart_delivery/features/customer/presentation/customer_shell.dart';
import 'package:smart_delivery/features/customer/presentation/home_screen.dart';
import 'package:smart_delivery/features/customer/presentation/order_tracking_screen.dart';
import 'package:smart_delivery/features/customer/presentation/orders_screen.dart';
import 'package:smart_delivery/features/customer/presentation/profile_screen.dart';
import 'package:smart_delivery/features/customer/presentation/restaurant_screen.dart';
import 'package:smart_delivery/features/home/role_home_placeholder.dart';
import 'package:smart_delivery/features/onboarding/onboarding_screen.dart';
import 'package:smart_delivery/features/splash/splash_screen.dart';

final routerProvider = Provider<GoRouter>((ref) {
  // Re-run the redirect whenever the login state changes
  final refresh = ValueNotifier<int>(0);
  ref.onDispose(refresh.dispose);
  ref.listen(authControllerProvider, (previous, next) => refresh.value++);

  String? redirect(BuildContext context, GoRouterState state) {
    final auth = ref.read(authControllerProvider);
    final location = state.matchedLocation;

    if (auth.status == AuthStatus.unknown) {
      return location == '/splash' ? null : '/splash';
    }

    if (auth.status == AuthStatus.authenticated) {
      final home = auth.user!.role.homePath;
      return location.startsWith(home) ? null : home;
    }

    // Not logged in
    if (location == '/splash') {
      return auth.onboardingSeen ? '/login' : '/onboarding';
    }
    const publicRoutes = ['/onboarding', '/login', '/register', '/otp'];
    return publicRoutes.contains(location) ? null : '/login';
  }

  return GoRouter(
    initialLocation: '/splash',
    refreshListenable: refresh,
    redirect: redirect,
    routes: [
      GoRoute(path: '/splash', builder: (context, state) => const SplashScreen()),
      GoRoute(path: '/onboarding', builder: (context, state) => const OnboardingScreen()),
      GoRoute(path: '/login', builder: (context, state) => const LoginScreen()),
      GoRoute(path: '/register', builder: (context, state) => const RegisterScreen()),
      GoRoute(
        path: '/otp',
        builder: (context, state) {
          final data = state.extra as RegisterData?;
          return data == null ? const LoginScreen() : OtpScreen(data: data);
        },
      ),

      // ---------------- Customer ----------------
      GoRoute(path: '/customer', redirect: (context, state) => '/customer/home'),
      StatefulShellRoute.indexedStack(
        builder: (context, state, shell) => CustomerShell(navigationShell: shell),
        branches: [
          StatefulShellBranch(
            routes: [GoRoute(path: '/customer/home', builder: (context, state) => const HomeScreen())],
          ),
          StatefulShellBranch(
            routes: [GoRoute(path: '/customer/orders', builder: (context, state) => const OrdersScreen())],
          ),
          StatefulShellBranch(
            routes: [GoRoute(path: '/customer/profile', builder: (context, state) => const ProfileScreen())],
          ),
        ],
      ),
      GoRoute(
        path: '/customer/restaurant/:id',
        builder: (context, state) => RestaurantScreen(id: state.pathParameters['id']!),
      ),
      GoRoute(path: '/customer/cart', builder: (context, state) => const CartScreen()),
      GoRoute(path: '/customer/checkout', builder: (context, state) => const CheckoutScreen()),
      GoRoute(
        path: '/customer/order/:id',
        builder: (context, state) => OrderTrackingScreen(id: state.pathParameters['id']!),
      ),

      // Other roles (screens coming in the next batches)
      GoRoute(path: '/restaurant', builder: (context, state) => const RoleHomePlaceholder()),
      GoRoute(path: '/driver', builder: (context, state) => const RoleHomePlaceholder()),
      GoRoute(path: '/admin', builder: (context, state) => const RoleHomePlaceholder()),
    ],
  );
});