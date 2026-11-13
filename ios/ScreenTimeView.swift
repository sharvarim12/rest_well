import SwiftUI
import FamilyControls
import DeviceActivity

struct ScreenTimeView: View {
    @ObservedObject private var authorization = AuthorizationCenter.shared
    @State private var requesting = false
    @State private var failure = false

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    if authorization.authorizationStatus == .approved,
                       let today = Calendar.current.dateInterval(of: .day, for: Date()) {
                        DeviceActivityReport(
                            .init("Restwise Daily Screen Time"),
                            filter: .init(segment: .daily(during: today), devices: .init([.iPhone]))
                        ).frame(minHeight: 150)
                    } else {
                        Text("Allow Screen Time access to see your iPhone activity in Restwise.")
                        Button("Connect Screen Time") {
                            Task { await connect() }
                        }.buttonStyle(.borderedProminent).disabled(requesting)
                        if failure {
                            Text("Screen Time access wasn’t granted. Check your iPhone settings or try again.")
                        }
                    }
                    Text("This report stays on your iPhone. Enter the total in Log your day to use it on the web dashboard.")
                        .font(.footnote).foregroundStyle(.secondary)
                }.frame(maxWidth: .infinity, alignment: .leading).padding()
            }.navigationTitle("Screen Time")
        }
    }

    @MainActor private func connect() async {
        requesting = true
        failure = false
        defer { requesting = false }
        do { try await authorization.requestAuthorization(for: .individual) }
        catch { failure = true }
    }
}
