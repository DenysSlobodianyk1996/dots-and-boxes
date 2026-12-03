import { App } from '@capacitor/app'
import router, { backToWelcome, isWelcomeSkipped, LEAVABLE_SCREENS, leaveScreen } from '@/router'
import { useLanguageMenu } from '@/shared/composables/useLanguageMenu'
import { useRulesPanel } from '@/shared/composables/useRulesPanel'
import { useStopDialog } from '@/shared/composables/useStopDialog'

// The Android back button closes what is open on top first and leaves the app only when nothing is
// (AR-3): the language menu, the rules panel, then the Stop dialog, then the privacy screen or
// History (back to where they were opened from, PV-3, HS-9), then Settings back to Welcome (like
// Home, SP-7) unless the launch skipped Welcome and it hasn't shown since (RP-5, RP-6), then exit
export async function listenToBackButton() {
  const languageMenu = useLanguageMenu()
  const rulesPanel = useRulesPanel()
  const stopDialog = useStopDialog()
  await App.addListener('backButton', () => {
    if (languageMenu.isOpen.value) return languageMenu.close()
    if (rulesPanel.isOpen.value) return rulesPanel.close()
    if (stopDialog.isOpen.value) return stopDialog.close()
    const route = router.currentRoute.value.name
    if (typeof route === 'string' && LEAVABLE_SCREENS.includes(route)) return leaveScreen()
    if (route === 'settings' && !isWelcomeSkipped()) return backToWelcome()
    void App.exitApp()
  })
}
