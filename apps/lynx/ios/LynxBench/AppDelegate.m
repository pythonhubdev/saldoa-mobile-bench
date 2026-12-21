// Minimal native iOS host for the Saldoa ReactLynx bundle: one LynxView, per
// https://lynxjs.org/guide/start/integrate-with-existing-apps (iOS), the counterpart of android/ MainActivity.kt.
#import <UIKit/UIKit.h>
#import <Lynx/LynxEnv.h>
#import <Lynx/LynxConfig.h>
#import <Lynx/LynxLoadMeta.h>
#import <Lynx/LynxTemplateData.h>
#import <Lynx/LynxView.h>
#import <Lynx/LynxViewBuilder.h>
#import <Lynx/LynxViewClientV2.h>
#import <Lynx/LynxPipelineEntry.h>
#import <XElement/LynxUIInput.h>
#import <XElement/LynxUISVG.h>

@interface AppDelegate : UIResponder <UIApplicationDelegate>
@end

@interface SceneDelegate : UIResponder <UIWindowSceneDelegate>
@property(nonatomic, strong) UIWindow *window;
@end

/// SPEC2 markers. Each screen's root carries `__lynx_timing_flag` (welcome_ready / home_ready / activity_ready).
/// Lynx emits a PipelineEntry once the flagged pipeline has been painted
/// (https://lynxjs.org/guide/performance/monitor-performance/timing-flag) and delivers it here (on its reporter
/// thread). A flag fires once, so each marker is logged once. iOS counterpart of Android's
/// `Log.i("SaldoaBench", ...)`: NSLog, i.e. the unified log (os_log) of process `lynx`, plus stderr.
@interface Markers : NSObject <LynxViewLifecycleV2>
@end

@implementation Markers {
  NSMutableSet<NSString *> *_seen;
}
- (instancetype)init {
  if ((self = [super init])) _seen = [NSMutableSet set];
  return self;
}
- (void)onPerformanceEvent:(LynxPerformanceEntry *)entry {
  if (![entry isKindOfClass:[LynxPipelineEntry class]]) return;
  NSString *ident = ((LynxPipelineEntry *)entry).identifier;
  if (![ident hasSuffix:@"_ready"]) return;
  @synchronized(_seen) {
    if ([_seen containsObject:ident]) return;
    [_seen addObject:ident];
  }
  NSLog(@"SALDOABENCH %@", ident);
}
@end

@implementation AppDelegate
- (BOOL)application:(UIApplication *)application
    didFinishLaunchingWithOptions:(NSDictionary *)launchOptions {
  // Before any other Lynx API (guide, "LynxEnv initialization"). The log service registers itself
  // (@LynxServiceRegister); like the Android host, no image or HTTP service is linked.
  [LynxEnv sharedInstance];
  return YES;
}
- (UISceneConfiguration *)application:(UIApplication *)application
    configurationForConnectingSceneSession:(UISceneSession *)session
                                   options:(UISceneConnectionOptions *)options {
  UISceneConfiguration *c = [[UISceneConfiguration alloc] initWithName:@"Default"
                                                           sessionRole:session.role];
  c.delegateClass = [SceneDelegate class];
  return c;
}
@end

@implementation SceneDelegate {
  LynxView *_lynxView;
  Markers *_markers;
}

- (void)scene:(UIScene *)scene
    willConnectToSession:(UISceneSession *)session
                 options:(UISceneConnectionOptions *)options {
  UIWindowScene *ws = (UIWindowScene *)scene;
  self.window = [[UIWindow alloc] initWithWindowScene:ws];
  UIViewController *vc = [[UIViewController alloc] init];
  vc.view.backgroundColor = [UIColor colorWithRed:0xF1 / 255.0 green:0xEF / 255.0 blue:0xE7 / 255.0 alpha:1];
  self.window.rootViewController = vc;
  [self.window makeKeyAndVisible];

  // Safe-area insets and window size in Lynx px (= pt), known synchronously once the window is in its scene
  // (the same globalProps as the Android host).
  CGSize size = self.window.bounds.size;
  UIEdgeInsets insets = self.window.safeAreaInsets;

  LynxConfig *config = [[LynxConfig alloc] initWithProvider:nil];
  // XElement, only what the screens use, registered by hand (as on Android): <svg> (sparkline; 4.3.0's iOS
  // LynxUISVG has no self-registration, only the experimental renderer-host path, which is not active) and <input>.
  [config registerUI:[LynxUISVG class] withName:@"svg"];
  [config registerUI:[LynxUIInput class] withName:@"input"];
  [config registerShadowNode:[LynxUIInputShadowNode class] withName:@"input"];

  _lynxView = [[LynxView alloc] initWithBuilderBlock:^(LynxViewBuilder *builder) {
    builder.config = config;
    builder.screenSize = size;
    builder.fontScale = 1.0;
    builder.frame = CGRectMake(0, 0, size.width, size.height);
  }];
  _lynxView.preferredLayoutWidth = size.width;
  _lynxView.preferredLayoutHeight = size.height;
  _lynxView.layoutWidthMode = LynxViewSizeModeExact;
  _lynxView.layoutHeightMode = LynxViewSizeModeExact;
  _markers = [Markers new];
  [_lynxView addLifecycleClient:_markers];
  [vc.view addSubview:_lynxView];

  // Instant first-frame rendering (https://lynxjs.org/guide/interaction/ifr): the bundle is read from the app
  // bundle synchronously and handed over as bytes, and the page needs no async data, so the main thread renders
  // Welcome inside this call, before the run loop commits the window's first frame.
  NSString *path = [[NSBundle mainBundle] pathForResource:@"res/main.lynx" ofType:@"bundle"];
  LynxLoadMeta *meta = [LynxLoadMeta new];
  meta.url = @"main.lynx.bundle";
  meta.binaryData = [NSData dataWithContentsOfFile:path];
  meta.globalProps = [[LynxTemplateData alloc] initWithDictionary:@{
    @"safeTop" : @(insets.top),
    @"safeBottom" : @(insets.bottom),
    @"screenHeight" : @(size.height),
    @"screenWidth" : @(size.width),
  }];
  [_lynxView loadTemplate:meta];
}

@end
