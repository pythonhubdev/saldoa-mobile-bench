# Adds files to an Xcode target: ruby tools/assets/add_ios_files.rb <project.xcodeproj> <target> <file>...
# Swift sources go into the compile phase, everything else into the bundle's resources. Files already there are skipped.
require "xcodeproj"
project = Xcodeproj::Project.open(ARGV[0])
target = project.targets.find { |t| t.name == ARGV[1] } or abort("no target #{ARGV[1]}")
group = project.main_group.find_subpath(ARGV[1], true)
ARGV[2..].each do |path|
  abs = File.expand_path(path)
  next if project.files.any? { |f| f.real_path.to_s == abs }
  ref = group.new_reference(abs)
  if abs.end_with?(".swift", ".m", ".mm") then target.source_build_phase.add_file_reference(ref)
  else target.resources_build_phase.add_file_reference(ref) end
end
project.save
