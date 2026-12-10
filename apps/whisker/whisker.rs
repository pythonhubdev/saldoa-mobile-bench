fn main() {
    whisker_cng::run(|app| {
        app.name("SaldoaWhisker")
            .bundle_id("in.saldoa.bench.whisker")
            .background("#F1EFE7")
            .version("0.1.0")
            .build_number(1);

        app.android(|a| {
            a.package("com.saldoa.bench.whisker")
                .application_id("com.saldoa.bench.whisker")
                .launcher_activity(".MainActivity")
                .min_sdk(24)
                .target_sdk(34);
        });

        app.ios(|i| {
            i.bundle_id("in.saldoa.bench.whisker")
                .scheme("SaldoaWhisker")
                .deployment_target("15.0");
        });
    });
}
