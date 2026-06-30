import os
import subprocess
import tempfile
from pathlib import Path

def get_file_size_mb(file_path):
    """Get file size in MB"""
    return os.path.getsize(file_path) / (1024 * 1024)

def compress_video_aggressive(input_path, output_path, target_size_mb=23):
    """
    Aggressively compress video to target size using multiple methods
    """
    try:
        # Try multiple approaches
        methods = [
            ('2-pass high compression', lambda: two_pass_compress(input_path, output_path, target_size_mb, 0.85)),
            ('CRF high compression', lambda: crf_compress(input_path, output_path, target_size_mb, 32)),
            ('CRF very high compression', lambda: crf_compress(input_path, output_path, target_size_mb, 35)),
            ('CRF extreme compression', lambda: crf_compress(input_path, output_path, target_size_mb, 40)),
            ('Scale down + CRF', lambda: scale_and_compress(input_path, output_path, target_size_mb))
        ]
        
        for method_name, method_func in methods:
            print(f"   Trying {method_name}...")
            success = method_func()
            if success:
                new_size = get_file_size_mb(output_path)
                if new_size <= 25:
                    print(f"   ✅ Success! Final size: {new_size:.2f}MB")
                    return True
                else:
                    print(f"   ⚠️ Still too large: {new_size:.2f}MB")
                    os.remove(output_path)
        
        print(f"   ❌ All methods failed")
        return False
        
    except Exception as e:
        print(f"   ❌ Error: {e}")
        return False

def two_pass_compress(input_path, output_path, target_size_mb, bitrate_factor=1.0):
    """2-pass encoding with adjustable bitrate"""
    try:
        duration = get_video_duration(input_path)
        if not duration:
            return False
        
        # Calculate bitrate with factor to make it smaller
        target_bitrate = (target_size_mb * 8 * 1024 * 1024) / duration
        target_bitrate = target_bitrate * bitrate_factor * 0.90  # Extra safety margin
        target_bitrate_kbps = int(target_bitrate / 1000)
        
        # Use a more aggressive preset
        cmd_pass1 = [
            'ffmpeg',
            '-i', input_path,
            '-c:v', 'libx264',
            '-b:v', f'{target_bitrate_kbps}k',
            '-pass', '1',
            '-f', 'null',
            '-y',
            'NUL'
        ]
        
        cmd_pass2 = [
            'ffmpeg',
            '-i', input_path,
            '-c:v', 'libx264',
            '-b:v', f'{target_bitrate_kbps}k',
            '-pass', '2',
            '-preset', 'slow',  # Slower = better compression
            '-c:a', 'aac',
            '-b:a', '96k',  # Lower audio bitrate
            '-movflags', '+faststart',
            '-y',
            output_path
        ]
        
        # Run passes
        subprocess.run(cmd_pass1, capture_output=True, text=True)
        result = subprocess.run(cmd_pass2, capture_output=True, text=True)
        
        # Clean up
        for f in ['ffmpeg2pass-0.log', 'ffmpeg2pass-0.log.mbtree']:
            if os.path.exists(f):
                os.remove(f)
        
        return result.returncode == 0 and os.path.exists(output_path)
        
    except:
        return False

def crf_compress(input_path, output_path, target_size_mb, crf_value):
    """CRF compression with specific value"""
    try:
        cmd = [
            'ffmpeg',
            '-i', input_path,
            '-c:v', 'libx264',
            '-crf', str(crf_value),
            '-preset', 'slower',  # Better compression
            '-c:a', 'aac',
            '-b:a', '96k',
            '-movflags', '+faststart',
            '-y',
            output_path
        ]
        
        result = subprocess.run(cmd, capture_output=True, text=True)
        return result.returncode == 0 and os.path.exists(output_path)
        
    except:
        return False

def scale_and_compress(input_path, output_path, target_size_mb):
    """Scale down resolution and compress"""
    try:
        # Get video info
        cmd = ['ffmpeg', '-i', input_path]
        result = subprocess.run(cmd, capture_output=True, text=True)
        
        # Try different scales
        scales = ['1280:720', '854:480', '640:360']
        
        for scale in scales:
            # Use high CRF with scaling
            cmd = [
                'ffmpeg',
                '-i', input_path,
                '-vf', f'scale={scale}',
                '-c:v', 'libx264',
                '-crf', '35',
                '-preset', 'slow',
                '-c:a', 'aac',
                '-b:a', '96k',
                '-movflags', '+faststart',
                '-y',
                output_path
            ]
            
            result = subprocess.run(cmd, capture_output=True, text=True)
            if result.returncode == 0 and os.path.exists(output_path):
                size = get_file_size_mb(output_path)
                if size <= 25:
                    return True
                else:
                    os.remove(output_path)
        
        return False
        
    except:
        return False

def get_video_duration(input_path):
    """Get video duration in seconds"""
    try:
        cmd = ['ffmpeg', '-i', input_path, '-f', 'null', '-']
        result = subprocess.run(cmd, capture_output=True, text=True)
        import re
        match = re.search(r'Duration: (\d{2}):(\d{2}):(\d{2}\.\d+)', result.stderr)
        if match:
            h, m, s = match.groups()
            return int(h) * 3600 + int(m) * 60 + float(s)
    except:
        pass
    return None

def process_specific_files():
    """Process only files that need more compression"""
    
    # These are the files that are still over 25MB
    problem_files = [
        r"F:\About me Github\robotics\feed\media\VID-20260606-WA0028.mp4",
        r"F:\About me Github\robotics\feed\media\VID-20260606-WA0029.mp4",
        r"F:\About me Github\robotics\feed\media\VID_20260618_110644.mp4"
    ]
    for file_path in problem_files:
        if not os.path.exists(file_path):
            print(f"⚠️ File not found: {file_path}")
            continue
        
        file_size = get_file_size_mb(file_path)
        print(f"\n📁 Processing: {Path(file_path).name} ({file_size:.2f}MB)")
        print(f"   Target: Under 25MB")
        
        # Create output with _compressed2 suffix
        file_dir = os.path.dirname(file_path)
        file_name = Path(file_path).stem
        file_ext = Path(file_path).suffix
        output_path = os.path.join(file_dir, f"{file_name}_compressed2{file_ext}")
        
        if os.path.exists(output_path):
            os.remove(output_path)
        
        success = compress_video_aggressive(file_path, output_path, target_size_mb=22)
        
        if success:
            new_size = get_file_size_mb(output_path)
            saved = file_size - new_size
            print(f"\n   ✅ Successfully compressed!")
            print(f"   📊 Original: {file_size:.2f}MB → New: {new_size:.2f}MB")
            print(f"   💾 Saved: {saved:.2f}MB ({saved/file_size*100:.1f}%)")
            print(f"\n   📁 Compressed file: {output_path}")
            
            # Ask if you want to replace the original
            response = input(f"\n   Replace original with compressed version? (y/n): ")
            if response.lower() == 'y':
                os.replace(output_path, file_path)
                print(f"   🔄 Replaced original!")
            else:
                print(f"   💾 Kept both files")
        else:
            print(f"   ❌ Failed to compress {Path(file_path).name}")

if __name__ == "__main__":
    print("🎯 Targeting files that are still over 25MB...")
    print("=" * 60)
    
    process_specific_files()
    
    print("\n" + "=" * 60)
    print("✅ Done!")