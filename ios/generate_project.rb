#!/usr/bin/env ruby
# Writes ios/Tintwork.xcodeproj. Run it again after adding Swift files or
# top-level web files:
#
#   gem install xcodeproj && ruby ios/generate_project.rb
#
# The web app stays at the repository root. The project references
# index.html, icon.svg, css/ and js/ from there, and Xcode copies them into
# the app bundle with their folder structure intact.
require 'xcodeproj'

here = __dir__
project = Xcodeproj::Project.new(File.join(here, 'Tintwork.xcodeproj'))
target = project.new_target(:application, 'Tintwork', :ios, '16.0')

# new_target links Foundation through a path tied to one SDK version.
# Swift links the system frameworks on its own, so the reference goes away.
target.frameworks_build_phase.clear
project.frameworks_group.clear

sources = project.main_group.new_group('Tintwork', 'Tintwork')
%w[TintworkApp.swift GameWebView.swift].each do |name|
  target.source_build_phase.add_file_reference(sources.new_file(name))
end
target.resources_build_phase.add_file_reference(sources.new_file('Assets.xcassets'))

web = project.main_group.new_group('Web', '..')
%w[index.html icon.svg].each do |name|
  target.resources_build_phase.add_file_reference(web.new_file(name))
end
%w[css js].each do |name|
  ref = web.new_reference(name)
  ref.last_known_file_type = 'folder'
  target.resources_build_phase.add_file_reference(ref)
end

target.build_configurations.each do |config|
  config.build_settings.merge!(
    'PRODUCT_BUNDLE_IDENTIFIER' => 'com.example.tintwork',
    'PRODUCT_NAME' => 'Tintwork',
    'MARKETING_VERSION' => '1.0',
    'CURRENT_PROJECT_VERSION' => '1',
    'SWIFT_VERSION' => '5.0',
    'TARGETED_DEVICE_FAMILY' => '1,2',
    'IPHONEOS_DEPLOYMENT_TARGET' => '16.0',
    'CODE_SIGN_STYLE' => 'Automatic',
    'ASSETCATALOG_COMPILER_APPICON_NAME' => 'AppIcon',
    'GENERATE_INFOPLIST_FILE' => 'YES',
    'INFOPLIST_KEY_CFBundleDisplayName' => 'Tintwork',
    'INFOPLIST_KEY_UILaunchScreen_Generation' => 'YES',
    'INFOPLIST_KEY_UIApplicationSceneManifest_Generation' => 'YES',
    'INFOPLIST_KEY_UISupportedInterfaceOrientations' =>
      'UIInterfaceOrientationPortrait UIInterfaceOrientationLandscapeLeft UIInterfaceOrientationLandscapeRight',
    'INFOPLIST_KEY_UISupportedInterfaceOrientations_iPad' =>
      'UIInterfaceOrientationPortrait UIInterfaceOrientationPortraitUpsideDown UIInterfaceOrientationLandscapeLeft UIInterfaceOrientationLandscapeRight',
    'INFOPLIST_KEY_NSPhotoLibraryAddUsageDescription' => 'Tintwork saves finished pictures to your photo library.',
    'LD_RUNPATH_SEARCH_PATHS' => '$(inherited) @executable_path/Frameworks',
  )
end
project.save
