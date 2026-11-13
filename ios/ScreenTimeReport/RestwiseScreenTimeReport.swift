import DeviceActivity
import SwiftUI

@main
struct RestwiseScreenTimeReport: DeviceActivityReportExtension {
    var body: some DeviceActivityReportScene { DailyTotalScene() }
}

struct DailyTotalScene: DeviceActivityReportScene {
    let context = DeviceActivityReport.Context("Restwise Daily Screen Time")
    let content: (TimeInterval?) -> DailyTotalView = { DailyTotalView(seconds: $0) }

    func makeConfiguration(representing data: DeviceActivityResults<DeviceActivityData>) async -> TimeInterval? {
        var total: TimeInterval?
        for await activity in data {
            for await segment in activity.activitySegments {
                total = (total ?? 0) + segment.totalActivityDuration
            }
        }
        return total
    }
}

struct DailyTotalView: View {
    let seconds: TimeInterval?
    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text("Today’s iPhone Screen Time").font(.headline)
            if let seconds {
                let minutes = Int(seconds / 60)
                Text("\(minutes / 60) hr \(minutes % 60) min").font(.title)
            } else {
                Text("No activity reported yet.").foregroundStyle(.secondary)
            }
        }.frame(maxWidth: .infinity, alignment: .leading)
    }
}
