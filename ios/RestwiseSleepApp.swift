import SwiftUI
import HealthKit

@main
struct RestwiseSleepApp: App {
    var body: some Scene { WindowGroup {
        TabView {
            SleepPreview().tabItem { Label("Sleep", systemImage: "moon") }
            ScreenTimeView().tabItem { Label("Screen Time", systemImage: "hourglass") }
        }
    } }
}

struct SleepPreview: View {
    private let store = HKHealthStore()
    @State private var message = "Read last night’s sleep from Apple Health."
    @State private var busy = false

    var body: some View {
        NavigationStack {
            Form {
                Section("Apple Watch sleep") {
                    Text(message).accessibilityAddTraits(.updatesFrequently)
                    Button("Read last night’s sleep") { Task { await readSleep() } }
                        .disabled(busy)
                }
                Section {
                    Text("This preview reads sleep on your iPhone. It does not upload your health data or read Screen Time.")
                }
            }.navigationTitle("Restwise")
        }
    }

    @MainActor private func readSleep() async {
        guard HKHealthStore.isHealthDataAvailable() else {
            message = "Apple Health is unavailable on this device."
            return
        }
        busy = true
        defer { busy = false }
        let type = HKCategoryType(.sleepAnalysis)
        do {
            try await store.requestAuthorization(toShare: [], read: [type])
            let now = Date()
            let cal = Calendar.current
            guard let noon = cal.date(bySettingHour: 12, minute: 0, second: 0, of: now),
                  let start = cal.date(byAdding: .day, value: -1, to: noon) else { return }
            let end = min(noon, now)
            let predicate = HKQuery.predicateForSamples(withStart: start, end: end)
            let query = HKSampleQueryDescriptor(predicates: [.categorySample(type: type, predicate: predicate)],
                                                 sortDescriptors: [])
            let samples = try await query.result(for: store)
            let asleep = HKCategoryValueSleepAnalysis.allAsleepValues.map(\.rawValue)
            let periods = samples.compactMap { sample -> DateInterval? in
                guard sample.sourceRevision.productType?.hasPrefix("Watch") == true,
                      asleep.contains(sample.value) else { return nil }
                let lower = max(sample.startDate, start), upper = min(sample.endDate, end)
                return lower < upper ? DateInterval(start: lower, end: upper) : nil
            }.sorted { $0.start < $1.start }
            var merged: [DateInterval] = []
            for period in periods {
                if let last = merged.last, period.start <= last.end {
                    merged[merged.count - 1] = DateInterval(start: last.start, end: max(last.end, period.end))
                } else { merged.append(period) }
            }
            guard !merged.isEmpty else {
                message = "No Apple Watch sleep found for last night. Check Sleep in Apple Health and verify Restwise has read access."
                return
            }
            let minutes = Int((merged.reduce(0) { $0 + $1.duration } / 60).rounded())
            message = "\(minutes / 60) hr \(minutes % 60) min asleep last night."
        } catch {
            message = "Couldn’t read Apple Health. Check permissions and try again."
        }
    }
}
