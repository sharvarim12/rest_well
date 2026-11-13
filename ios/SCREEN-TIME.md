# Test the built-in Screen Time connection

1. Follow ios/README.md to make the SwiftUI iOS app in Xcode. Add RestwiseSleepApp.swift and ScreenTimeView.swift to the app target.
2. Add the Family Controls capability to the app under Signing & Capabilities. Keep HealthKit enabled for the Sleep tab.
3. Add a Device Activity Report Extension target. Use the same signing team and a unique bundle identifier prefixed by the app bundle identifier. Keep Xcode's generated extension configuration; replace its generated Swift report files with ScreenTimeReport/RestwiseScreenTimeReport.swift. Add that file only to the extension target. Confirm Family Controls is enabled and the extension is embedded in the app.
4. Build and run the app on a physical iPhone with Settings → Screen Time → App & Website Activity enabled. Open Screen Time → Connect Screen Time and approve the iOS prompt.
5. Compare the report with Settings → Screen Time → Day, using iPhone activity rather than the combined device total. Check that denying permission leaves the connection button available. This is an individual authorization preview; child accounts and Family Sharing need separate testing.

Apple requires Family Controls distribution approval for the app and report extension before distribution. The report displays activity locally; it does not export usage or populate the Restwise website.
