# Restwise Apple Health preview

Create an iOS App in Xcode (SwiftUI, iOS 17+). Replace its generated App and ContentView source with RestwiseSleepApp.swift. Select your signing team and enable HealthKit under Signing & Capabilities. In the target’s Info settings, add Privacy – Health Share Usage Description (NSHealthShareUsageDescription): “Restwise reads Apple Watch sleep duration to show your nightly sleep summary.”

Run on the paired iPhone. Confirm Apple Health contains Watch-recorded sleep, tap Read last night’s sleep, then allow Sleep access. Compare with the same local noon-to-noon window in Health. The prototype counts asleep intervals from Watch sources, clips them to the window, and merges overlaps. No records are sent to Restwise. Check that denying permission shows an empty state and that awake and in-bed intervals do not count.

Next: add an explicit authenticated import of nightly totals with separate storage from manual screen-time readings. Keep screen time manual until an iPhone Screen Time feature can be tested under Apple’s entitlement and data access rules.
