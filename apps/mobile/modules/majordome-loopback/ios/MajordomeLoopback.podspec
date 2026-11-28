Pod::Spec.new do |s|
  s.name = 'MajordomeLoopback'
  s.version = '1.0.0'
  s.summary = 'Answers the last page of a sign-in that returns to this device.'
  s.description = 'Some AI accounts end their sign-in on an address of the device itself. This listens there once, on 127.0.0.1 only, hands the address to the app and sends the browser back to it.'
  s.author = 'Majordome'
  s.homepage = 'https://majord.me'
  s.platform = :ios, '18.0'
  s.source = { :path => '.' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files = '*.swift'
end
