import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { HydrationGate } from '@/components';
import { FEATURES } from '@/config/features';
import { AuthLoginModal } from '@/features/auth/screens/AuthLoginModal';
import { ContentAdminScreen } from '@/features/content/screens/ContentAdminScreen';
import { PreLoginScreen } from '@/features/auth/screens/PreLoginScreen';
import { SplashScreen } from '@/features/auth/screens/SplashScreen';
import { PrivacyVaultScreen } from '@/features/assistant/screens/PrivacyVaultScreen';
import { RewardsWalletScreen } from '@/features/assistant/screens/RewardsWalletScreen';
import { SahabatProfileScreen } from '@/features/assistant/screens/SahabatProfileScreen';
import { SahabatWondrScreen } from '@/features/assistant/screens/SahabatWondrScreen';
import { WondrWrappedScreen } from '@/features/assistant/screens/WondrWrappedScreen';
import { DashboardScreen } from '@/features/dashboard/screens/DashboardScreen';
import { AllAccountsScreen } from '@/features/portfolio/screens/AllAccountsScreen';
import { PensionDetailScreen } from '@/features/portfolio/screens/PensionDetailScreen';
import { PortfolioScreen } from '@/features/portfolio/screens/PortfolioScreen';
import { QrisComingSoonScreen } from '@/features/qris/screens/QrisComingSoonScreen';
import { QrisPaymentScreen } from '@/features/qris/screens/QrisPaymentScreen';
import { QrisScannerScreen } from '@/features/qris/screens/QrisScannerScreen';
import { BranchLocatorScreen } from '@/features/location/screens/BranchLocatorScreen';
import { TransactionDetailScreen } from '@/features/history/screens/TransactionDetailScreen';
import { TransactionFilterScreen } from '@/features/history/screens/TransactionFilterScreen';
import { TransactionHistoryScreen } from '@/features/history/screens/TransactionHistoryScreen';
import { CategoryTransactionsScreen } from '@/features/insight/screens/CategoryTransactionsScreen';
import { InsightDetailScreen } from '@/features/insight/screens/InsightDetailScreen';
import { RecapSettingsScreen } from '@/features/insight/screens/RecapSettingsScreen';
import { RekapDetailScreen } from '@/features/insight/screens/RekapDetailScreen';
import { NewRecipientScreen } from '@/features/transfer/screens/NewRecipientScreen';
import { PinVerificationScreen } from '@/features/transfer/screens/PinVerificationScreen';
import { AccountInfoScreen } from '@/features/transaksi/screens/AccountInfoScreen';
import { EwalletListScreen } from '@/features/ewallet/screens/EwalletListScreen';
import { EwalletLinkScreen } from '@/features/ewallet/screens/EwalletLinkScreen';
import { EwalletVerifyScreen } from '@/features/ewallet/screens/EwalletVerifyScreen';
import { EwalletTopupScreen } from '@/features/ewallet/screens/EwalletTopupScreen';
import { TopupConfirmScreen } from '@/features/ewallet/screens/TopupConfirmScreen';
import { TransferConfirmScreen } from '@/features/transfer/screens/TransferConfirmScreen';
import { TransferDetailScreen } from '@/features/transfer/screens/TransferDetailScreen';
import { TransferHubScreen } from '@/features/transfer/screens/TransferHubScreen';
import { TransferSuccessScreen } from '@/features/transfer/screens/TransferSuccessScreen';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import { linking, openPendingDeepLink } from './linking';
import type { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

// The guard screen pops itself at once; transparent + no animation so nothing flashes.
const QRIS_GUARD_OPTIONS = { presentation: 'transparentModal', animation: 'none' } as const;

export function RootNavigator() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const hasSeenSplash = useUiStore((s) => s.hasSeenSplash);

  useEffect(() => {
    if (isAuthenticated) openPendingDeepLink();
  }, [isAuthenticated]);

  return (
    <HydrationGate>
      <NavigationContainer linking={linking}>
        <Stack.Navigator
          initialRouteName={isAuthenticated ? 'Dashboard' : hasSeenSplash ? 'PreLogin' : 'Splash'}
          screenOptions={{ headerShown: false }}
        >
          {!isAuthenticated ? (
            <>
              <Stack.Screen name="Splash" component={SplashScreen} />
              <Stack.Screen name="PreLogin" component={PreLoginScreen} />
              <Stack.Screen
                name="AuthLogin"
                component={AuthLoginModal}
                options={{ presentation: 'modal' }}
              />
              <Stack.Screen name="ContentAdmin" component={ContentAdminScreen} />
            </>
          ) : (
            <>
              <Stack.Screen name="Dashboard" component={DashboardScreen} />
              <Stack.Screen name="Portfolio" component={PortfolioScreen} />
              <Stack.Screen name="AllAccounts" component={AllAccountsScreen} />
              <Stack.Screen name="AccountInfo" component={AccountInfoScreen} />
              <Stack.Screen name="PensionDetail" component={PensionDetailScreen} />
              <Stack.Screen name="SahabatWondr" component={SahabatWondrScreen} />
              <Stack.Screen name="SahabatProfile" component={SahabatProfileScreen} />
              {FEATURES.privacyVault ? (
                <Stack.Screen name="PrivacyVault" component={PrivacyVaultScreen} />
              ) : null}
              <Stack.Screen name="RewardsWallet" component={RewardsWalletScreen} />
              <Stack.Screen name="WondrWrapped" component={WondrWrappedScreen} />
              <Stack.Screen
                name="QrisScanner"
                component={FEATURES.qris ? QrisScannerScreen : QrisComingSoonScreen}
                options={FEATURES.qris ? undefined : QRIS_GUARD_OPTIONS}
              />
              <Stack.Screen name="BranchLocator" component={BranchLocatorScreen} />
              <Stack.Screen
                name="QrisPayment"
                component={FEATURES.qris ? QrisPaymentScreen : QrisComingSoonScreen}
                options={FEATURES.qris ? undefined : QRIS_GUARD_OPTIONS}
              />
              <Stack.Screen name="InsightDetail" component={InsightDetailScreen} />
              <Stack.Screen name="RekapDetail" component={RekapDetailScreen} />
              <Stack.Screen name="CategoryTransactions" component={CategoryTransactionsScreen} />
              <Stack.Screen name="RecapSettings" component={RecapSettingsScreen} />
              <Stack.Screen name="TransactionHistory" component={TransactionHistoryScreen} />
              <Stack.Screen name="TransactionDetail" component={TransactionDetailScreen} />
              <Stack.Screen name="TransactionFilter" component={TransactionFilterScreen} />
              <Stack.Screen name="TransferHub" component={TransferHubScreen} />
              <Stack.Screen name="NewRecipient" component={NewRecipientScreen} />
              <Stack.Screen name="TransferDetail" component={TransferDetailScreen} />
              <Stack.Screen
                name="TransferConfirm"
                component={TransferConfirmScreen}
                options={{ presentation: 'transparentModal', animation: 'fade' }}
              />
              <Stack.Screen
                name="PinVerification"
                component={PinVerificationScreen}
                options={{ presentation: 'modal' }}
              />
              <Stack.Screen
                name="TransferSuccess"
                component={TransferSuccessScreen}
                options={{ gestureEnabled: false }}
              />
              <Stack.Screen name="EwalletList" component={EwalletListScreen} />
              <Stack.Screen name="EwalletLink" component={EwalletLinkScreen} />
              <Stack.Screen name="EwalletVerify" component={EwalletVerifyScreen} />
              <Stack.Screen name="EwalletTopup" component={EwalletTopupScreen} />
              <Stack.Screen name="TopupConfirm" component={TopupConfirmScreen} />
            </>
          )}
        </Stack.Navigator>
      </NavigationContainer>
    </HydrationGate>
  );
}
